sap.ui.define([
	"procurement/controller/BaseController"
], function (BaseController) {
	"use strict";

	return BaseController.extend("procurement.controller.Dashboard", {

		onInit: function () {
			this.getRouter().getRoute("dashboard").attachPatternMatched(this._onRouteMatched, this);
		},

		_onRouteMatched: function () {
			// The two OData KPIs are counted once per visit; the two request
			// KPIs are formatter-driven and update themselves.
			this._readCount("/Products", "/kpi/products");
			this._readCount("/Suppliers", "/kpi/suppliers");
			this.getLocalModel().refresh(true);
		},

		/**
		 * Counts an entity set without dragging the whole collection over the
		 * wire: one row plus $inlinecount.
		 */
		_readCount: function (sEntitySet, sTargetPath) {
			const oLocal = this.getLocalModel();

			this.getOwnerComponent().getModel().read(sEntitySet, {
				urlParameters: {
					"$top": "1",
					"$inlinecount": "allpages"
				},
				success: function (oData) {
					// NumericContent.value is a string property.
					oLocal.setProperty(sTargetPath, String(parseInt(oData.__count, 10) || 0));
				},
				error: function (oError) {
					oLocal.setProperty(sTargetPath, "0");
					this.showError("errorCount", [sEntitySet, oError.message || ""]);
				}.bind(this)
			});
		},

		onProductsTilePress: function () {
			this.getRouter().navTo("productCatalog");
		},

		onSuppliersTilePress: function () {
			if (this.isOfficer()) {
				this.getRouter().navTo("suppliers");
			} else {
				this.showError("accessDeniedSuppliers");
			}
		},

		onApprovalsTilePress: function () {
			if (this.isOfficer()) {
				this.getRouter().navTo("approvals");
			} else {
				this.showError("accessDeniedApprovals");
			}
		}
	});
});
