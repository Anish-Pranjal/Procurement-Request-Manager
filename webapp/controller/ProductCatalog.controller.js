sap.ui.define([
	"procurement/controller/BaseController",
	"sap/ui/core/Fragment",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter"
], function (BaseController, Fragment, Filter, FilterOperator, Sorter) {
	"use strict";

	return BaseController.extend("procurement.controller.ProductCatalog", {

		onInit: function () {
			this._sSearchQuery = "";
			this._aFacetFilters = [];
			this.getRouter().getRoute("productCatalog").attachPatternMatched(this._onRouteMatched, this);
		},

		_onRouteMatched: function () {
			// Nothing to re-read: the table binding is declarative and UI5 keeps
			// the already-loaded pages. Search and filters survive the round trip.
		},

		// ---------- search ----------------------------------------------------

		/**
		 * FilterOperator.Contains on a V2 model is serialised as
		 * substringof('<query>', ProductName) by the ODataListBinding.
		 */
		onSearch: function (oEvent) {
			this._sSearchQuery = (oEvent.getParameter("query") !== undefined
				? oEvent.getParameter("query")
				: oEvent.getParameter("newValue")) || "";
			this._applyFilters();
		},

		// ---------- sort and filter dialog -------------------------------------

		onOpenSortFilter: function () {
			this._getSortFilterDialog().then(function (oDialog) {
				oDialog.open();
			});
		},

		_getSortFilterDialog: function () {
			if (!this._pSortFilterDialog) {
				this._pSortFilterDialog = Fragment.load({
					id: this.getView().getId(),
					name: "procurement.view.fragment.SortFilterDialog",
					controller: this
				}).then(function (oDialog) {
					this.getView().addDependent(oDialog);
					return oDialog;
				}.bind(this));
			}
			return this._pSortFilterDialog;
		},

		onSortFilterConfirm: function (oEvent) {
			const oParams = oEvent.getParameters();
			const oTable = this.byId("productsTable");
			const oBinding = oTable.getBinding("items");

			// --- sorting ---
			if (oBinding && oParams.sortItem) {
				oBinding.sort(new Sorter(oParams.sortItem.getKey(), oParams.sortDescending));
			}

			// --- filtering ---
			const aCategory = [];
			const aStock = [];
			let oDiscontinued = null;

			(oParams.filterItems || []).forEach(function (oItem) {
				const sParentKey = oItem.getParent().getKey();
				const sKey = oItem.getKey();

				if (sParentKey === "CategoryID") {
					aCategory.push(new Filter("CategoryID", FilterOperator.EQ, parseInt(sKey, 10)));
				} else if (sParentKey === "StockStatus") {
					if (sKey === "IN") {
						aStock.push(new Filter("UnitsInStock", FilterOperator.GT, 20));
					} else if (sKey === "LOW") {
						aStock.push(new Filter({
							filters: [
								new Filter("UnitsInStock", FilterOperator.GT, 0),
								new Filter("UnitsInStock", FilterOperator.LE, 20)
							],
							and: true
						}));
					} else if (sKey === "OUT") {
						aStock.push(new Filter("UnitsInStock", FilterOperator.EQ, 0));
					}
				} else if (sParentKey === "Discontinued") {
					oDiscontinued = new Filter("Discontinued", FilterOperator.EQ, sKey === "DISCONTINUED");
				}
			});

			this._aFacetFilters = [];
			if (aCategory.length) {
				this._aFacetFilters.push(new Filter({ filters: aCategory, and: false }));
			}
			if (aStock.length) {
				this._aFacetFilters.push(new Filter({ filters: aStock, and: false }));
			}
			if (oDiscontinued) {
				this._aFacetFilters.push(oDiscontinued);
			}

			this._applyFilters();
		},

		onSortFilterReset: function () {
			this._aFacetFilters = [];
			this._applyFilters();
		},

		_applyFilters: function () {
			const oBinding = this.byId("productsTable").getBinding("items");
			if (!oBinding) {
				return;
			}

			const aFilters = this._aFacetFilters.slice();
			if (this._sSearchQuery) {
				aFilters.push(new Filter("ProductName", FilterOperator.Contains, this._sSearchQuery));
			}

			oBinding.filter(aFilters.length ? new Filter({ filters: aFilters, and: true }) : []);
		},

		// ---------- table -------------------------------------------------------

		onTableUpdateFinished: function (oEvent) {
			const iTotal = oEvent.getParameter("total");
			this.byId("tableHeader").setText(
				iTotal ? this.getText("productsHeaderCount", [iTotal]) : this.getText("productsHeader")
			);
		},

		onProductPress: function (oEvent) {
			const oContext = oEvent.getSource().getBindingContext();
			this.getRouter().navTo("productDetail", {
				productId: oContext.getProperty("ProductID")
			});
		}
	});
});
