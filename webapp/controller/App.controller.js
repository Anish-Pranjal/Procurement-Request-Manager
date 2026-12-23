sap.ui.define([
	"procurement/controller/BaseController",
	"sap/m/MessageToast"
], function (BaseController, MessageToast) {
	"use strict";

	// Route name -> side navigation key. Detail routes highlight their parent.
	const NAV_KEY_BY_ROUTE = {
		"dashboard": "dashboard",
		"productCatalog": "productCatalog",
		"productDetail": "productCatalog",
		"createRequest": "createRequest",
		"createRequestForProduct": "createRequest",
		"suppliers": "suppliers",
		"supplierDetail": "suppliers",
		"approvals": "approvals"
	};

	return BaseController.extend("procurement.controller.App", {

		onInit: function () {
			this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());

			// Keep the side navigation highlight in step with the URL, including
			// deep links and browser back/forward.
			this.getRouter().attachRouteMatched(function (oEvent) {
				const sRoute = oEvent.getParameter("name");
				if (NAV_KEY_BY_ROUTE[sRoute]) {
					this.getLocalModel().setProperty("/nav/selectedKey", NAV_KEY_BY_ROUTE[sRoute]);
				}
			}, this);
		},

		onSideNavToggle: function () {
			const oModel = this.getLocalModel();
			oModel.setProperty("/nav/sideExpanded", !oModel.getProperty("/nav/sideExpanded"));
		},

		onNavItemSelect: function (oEvent) {
			const sKey = oEvent.getParameter("item").getKey();
			this.getRouter().navTo(sKey);
		},

		onRoleChange: function (oEvent) {
			const sRole = oEvent.getParameter("item").getKey();
			MessageToast.show(this.getText("roleChanged", [
				this.getText(sRole === "Officer" ? "roleOfficer" : "roleEmployee")
			]));

			// An employee standing on an officer-only screen gets moved off it.
			const sKey = this.getLocalModel().getProperty("/nav/selectedKey");
			if (sRole !== "Officer" && (sKey === "suppliers" || sKey === "approvals")) {
				this.getRouter().navTo("dashboard");
			}
		}
	});
});
