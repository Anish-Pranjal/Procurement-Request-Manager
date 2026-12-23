sap.ui.define([
	"procurement/controller/BaseController",
	"sap/f/FlexibleColumnLayoutSemanticHelper",
	"sap/f/library",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator"
], function (BaseController, FlexibleColumnLayoutSemanticHelper, fioriLibrary, Filter, FilterOperator) {
	"use strict";

	const LayoutType = fioriLibrary.LayoutType;

	return BaseController.extend("procurement.controller.SupplierDirectory", {

		onInit: function () {
			const oRouter = this.getRouter();
			oRouter.getRoute("suppliers").attachPatternMatched(this._onMasterMatched, this);
			oRouter.getRoute("supplierDetail").attachPatternMatched(this._onDetailMatched, this);
		},

		/**
		 * The semantic helper decides which layout each action should produce and
		 * which of the column buttons make sense on the current device.
		 */
		_getSemanticHelper: function () {
			if (!this._oSemanticHelper) {
				this._oSemanticHelper = FlexibleColumnLayoutSemanticHelper.getInstanceFor(
					this.byId("fcl"),
					{
						defaultTwoColumnLayoutType: LayoutType.TwoColumnsMidExpanded,
						defaultThreeColumnLayoutType: LayoutType.ThreeColumnsMidExpanded
					}
				);
			}
			return this._oSemanticHelper;
		},

		// ---------- routing ------------------------------------------------------

		_onMasterMatched: function () {
			if (!this.guardOfficerOnly()) {
				return;
			}
			const oModel = this.getLocalModel();
			oModel.setProperty("/fclLayout", LayoutType.OneColumn);
			oModel.setProperty("/selectedSupplierId", null);
			this.byId("supplierList").removeSelections(true);
			this._updateActionButtons();
		},

		_onDetailMatched: function (oEvent) {
			if (!this.guardOfficerOnly()) {
				return;
			}
			const sSupplierId = oEvent.getParameter("arguments").supplierId;
			const oModel = this.getLocalModel();

			oModel.setProperty("/selectedSupplierId", sSupplierId);
			if (oModel.getProperty("/fclLayout") === LayoutType.OneColumn) {
				oModel.setProperty("/fclLayout", this._getSemanticHelper().getDefaultLayouts().defaultTwoColumnLayoutType);
			}

			this._bindDetail(sSupplierId);
			this._syncMasterSelection(sSupplierId);
			this._updateActionButtons();
		},

		/**
		 * One expanded read supplies the profile and the product table.
		 * V2 nests expands with a path, not the V4 parenthesis syntax.
		 */
		_bindDetail: function (sSupplierId) {
			const oDetail = this.byId("supplierDetail");

			oDetail.bindElement({
				path: "/Suppliers(" + encodeURIComponent(sSupplierId) + ")",
				parameters: {
					expand: "Products/Category"
				},
				events: {
					dataRequested: function () {
						oDetail.setBusy(true);
					},
					dataReceived: function (oData) {
						oDetail.setBusy(false);
						if (!oData.getParameter("data")) {
							this.showError("errorSupplierNotFound", [sSupplierId]);
							this.getRouter().navTo("suppliers", {}, true);
						}
					}.bind(this)
				}
			});
		},

		_syncMasterSelection: function (sSupplierId) {
			const oList = this.byId("supplierList");
			const fnSelect = function () {
				const oItem = oList.getItems().find(function (oListItem) {
					const oContext = oListItem.getBindingContext();
					return oContext && String(oContext.getProperty("SupplierID")) === String(sSupplierId);
				});
				if (oItem) {
					oList.setSelectedItem(oItem);
				}
			};

			if (oList.getItems().length) {
				fnSelect();
			} else {
				oList.attachEventOnce("updateFinished", fnSelect);
			}
		},

		// ---------- interaction ---------------------------------------------------

		onSupplierSelect: function (oEvent) {
			const oContext = oEvent.getParameter("listItem").getBindingContext();
			this.getRouter().navTo("supplierDetail", {
				supplierId: oContext.getProperty("SupplierID")
			});
		},

		onSupplierSearch: function (oEvent) {
			const sQuery = (oEvent.getParameter("query") !== undefined
				? oEvent.getParameter("query")
				: oEvent.getParameter("newValue")) || "";
			const oBinding = this.byId("supplierList").getBinding("items");

			if (!oBinding) {
				return;
			}
			oBinding.filter(sQuery ? [new Filter({
				filters: [
					new Filter("CompanyName", FilterOperator.Contains, sQuery),
					new Filter("Country", FilterOperator.Contains, sQuery),
					new Filter("City", FilterOperator.Contains, sQuery)
				],
				and: false
			})] : []);
		},

		onSupplierProductPress: function (oEvent) {
			const oContext = oEvent.getSource().getBindingContext();
			this.getRouter().navTo("productDetail", {
				productId: oContext.getProperty("ProductID")
			});
		},

		// ---------- column actions --------------------------------------------------

		onFclStateChange: function (oEvent) {
			this.getLocalModel().setProperty("/fclLayout", oEvent.getParameter("layout"));
			this._updateActionButtons();
		},

		onToggleFullScreen: function () {
			const oUiState = this._getSemanticHelper().getCurrentUIState();
			const oNext = oUiState.actionButtonsInfo.midColumn;
			const sTarget = oNext.fullScreen || oNext.exitFullScreen;
			if (sTarget) {
				this.getLocalModel().setProperty("/fclLayout", sTarget);
				this._updateActionButtons();
			}
		},

		onCloseDetail: function () {
			this.getRouter().navTo("suppliers", {}, true);
		},

		_updateActionButtons: function () {
			const oInfo = this._getSemanticHelper().getCurrentUIState().actionButtonsInfo.midColumn;
			let sIcon = "";
			if (oInfo.fullScreen) {
				sIcon = "sap-icon://full-screen";
			} else if (oInfo.exitFullScreen) {
				sIcon = "sap-icon://exit-full-screen";
			}

			this.getLocalModel().setProperty("/fclActions", {
				fullScreenIcon: sIcon,
				closeVisible: !!oInfo.closeColumn
			});
		}
	});
});
