sap.ui.define([
	"procurement/controller/BaseController",
	"sap/ui/core/Fragment",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/library",
	"sap/m/MessageBox",
	"sap/m/MessageToast"
], function (BaseController, Fragment, Filter, FilterOperator, coreLibrary, MessageBox, MessageToast) {
	"use strict";

	const ValueState = coreLibrary.ValueState;

	return BaseController.extend("procurement.controller.ProductDetail", {

		onInit: function () {
			this.getRouter().getRoute("productDetail").attachPatternMatched(this._onRouteMatched, this);
		},

		_onRouteMatched: function (oEvent) {
			const sProductId = oEvent.getParameter("arguments").productId;
			this._sProductId = sProductId;

			const oView = this.getView();
			const sPath = "/Products(" + encodeURIComponent(sProductId) + ")";

			oView.setBusy(true);

			// One request brings the product, its category and its supplier.
			oView.bindElement({
				path: sPath,
				parameters: {
					expand: "Supplier,Category"
				},
				events: {
					dataRequested: function () {
						oView.setBusy(true);
					},
					dataReceived: function (oData) {
						oView.setBusy(false);
						// A missing entity comes back as undefined data rather
						// than an error, so it is checked explicitly.
						if (!oData.getParameter("data")) {
							this.getRouter().getTargets().display("notFound");
						}
					}.bind(this),
					change: function () {
						if (!oView.getBindingContext()) {
							oView.setBusy(false);
						}
					}
				}
			});

			this._filterOrderHistory(sProductId);
		},

		/**
		 * The order-history table declares its path in the view; the product
		 * filter can only be applied once the route tells us which product.
		 */
		_filterOrderHistory: function (sProductId) {
			const oTable = this.byId("orderHistoryTable");
			const oBinding = oTable.getBinding("items");
			const oFilter = new Filter("ProductID", FilterOperator.EQ, parseInt(sProductId, 10));

			if (oBinding) {
				oBinding.filter([oFilter]);
			} else {
				// Binding is not initialised yet on a cold deep link.
				oTable.attachEventOnce("updateStarted", function () {
					oTable.getBinding("items").filter([oFilter]);
				});
			}
		},

		onNavBack: function () {
			this.navBack("productCatalog");
		},

		onOpenFullForm: function () {
			this.getRouter().navTo("createRequestForProduct", { productId: this._sProductId });
		},

		// ---------- quick request dialog ---------------------------------------

		onOpenRaiseRequest: function () {
			this._getDialog().then(function (oDialog) {
				this.byId("dialogQuantity").setValue(1);
				this.byId("dialogNotes").setValue("");
				this.byId("dialogNotes").setValueState(ValueState.None);
				this.byId("dialogPriority").setSelectedKey("Medium");
				oDialog.open();
			}.bind(this));
		},

		/**
		 * Lazy loading with caching: the fragment is built on first use and
		 * reopened thereafter.
		 */
		_getDialog: function () {
			if (!this._pDialog) {
				this._pDialog = Fragment.load({
					id: this.getView().getId(),
					name: "procurement.view.fragment.RaiseRequestDialog",
					controller: this
				}).then(function (oDialog) {
					this.getView().addDependent(oDialog);
					return oDialog;
				}.bind(this));
			}
			return this._pDialog;
		},

		onDialogQuantityChange: function (oEvent) {
			const oInput = oEvent.getSource();
			oInput.setValueState(oInput.getValue() >= 1 ? ValueState.None : ValueState.Error);
			oInput.setValueStateText(this.getText("vQuantityMin"));
		},

		onDialogNotesChange: function (oEvent) {
			oEvent.getSource().setValueState(ValueState.None);
		},

		onRaiseRequestSubmit: function () {
			const oQuantity = this.byId("dialogQuantity");
			const oNotes = this.byId("dialogNotes");
			const oContext = this.getView().getBindingContext();
			let bValid = true;

			if (!oQuantity.getValue() || oQuantity.getValue() < 1) {
				oQuantity.setValueState(ValueState.Error);
				oQuantity.setValueStateText(this.getText("vQuantityMin"));
				bValid = false;
			}
			if (!oNotes.getValue().trim()) {
				oNotes.setValueState(ValueState.Error);
				oNotes.setValueStateText(this.getText("vJustificationRequired"));
				bValid = false;
			}
			if (!bValid || !oContext) {
				return;
			}

			// Quick requests default to a two-week lead time.
			const oRequiredBy = new Date();
			oRequiredBy.setDate(oRequiredBy.getDate() + 14);

			const sId = this.addRequest({
				productId: oContext.getProperty("ProductID"),
				productName: oContext.getProperty("ProductName"),
				category: oContext.getProperty("Category/CategoryName") || "",
				unitPrice: oContext.getProperty("UnitPrice"),
				quantity: oQuantity.getValue(),
				requiredBy: oRequiredBy,
				priority: this.byId("dialogPriority").getSelectedKey(),
				justification: oNotes.getValue().trim()
			});

			this._getDialog().then(function (oDialog) {
				oDialog.close();
				MessageBox.success(this.getText("requestCreated", [sId]), {
					title: this.getText("submitSuccessTitle")
				});
			}.bind(this));
		},

		onRaiseRequestCancel: function () {
			this._getDialog().then(function (oDialog) {
				oDialog.close();
				MessageToast.show(this.getText("requestDiscarded"));
			}.bind(this));
		},

		onRaiseRequestClose: function () {
			this.byId("dialogNotes").setValueState(ValueState.None);
			this.byId("dialogQuantity").setValueState(ValueState.None);
		}
	});
});
