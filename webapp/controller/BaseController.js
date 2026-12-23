sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/core/UIComponent",
	"sap/ui/core/routing/History",
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"procurement/model/formatter"
], function (Controller, UIComponent, History, MessageBox, MessageToast, formatter) {
	"use strict";

	return Controller.extend("procurement.controller.BaseController", {

		formatter: formatter,

		getRouter: function () {
			return UIComponent.getRouterFor(this);
		},

		getModel: function (sName) {
			return this.getView().getModel(sName);
		},

		setModel: function (oModel, sName) {
			return this.getView().setModel(oModel, sName);
		},

		getLocalModel: function () {
			return this.getOwnerComponent().getModel("local");
		},

		getResourceBundle: function () {
			return this.getOwnerComponent().getModel("i18n").getResourceBundle();
		},

		getText: function (sKey, aArgs) {
			return this.getResourceBundle().getText(sKey, aArgs);
		},

		isOfficer: function () {
			return this.getLocalModel().getProperty("/user/role") === "Officer";
		},

		/**
		 * Hiding a nav item does not block a route, so officer-only views call
		 * this from onRouteMatched and bounce an employee back to the dashboard.
		 */
		guardOfficerOnly: function () {
			if (this.isOfficer()) {
				return true;
			}
			MessageToast.show(this.getText("accessDenied"));
			this.getRouter().navTo("dashboard", {}, true);
			return false;
		},

		navBack: function (sFallbackRoute) {
			const sPrevHash = History.getInstance().getPreviousHash();
			if (sPrevHash !== undefined) {
				window.history.go(-1);
			} else {
				this.getRouter().navTo(sFallbackRoute || "dashboard", {}, true);
			}
		},

		showError: function (sKey, aArgs) {
			MessageBox.error(this.getText(sKey, aArgs), {
				title: this.getText("errorTitle")
			});
		},

		/**
		 * Pushes a request onto the shared local array. Used by both the full
		 * form (view 4) and the quick dialog (view 3), so the two entry points
		 * can never drift apart.
		 */
		addRequest: function (oRequest) {
			const oModel = this.getLocalModel();
			const aRequests = oModel.getProperty("/requests");
			const iNext = oModel.getProperty("/nextRequestId");
			const sId = "PR-" + String(iNext).padStart(4, "0");

			aRequests.push(Object.assign({
				requestId: sId,
				status: "Pending",
				createdAt: new Date(),
				requestedBy: oModel.getProperty("/user/name")
			}, oRequest));

			oModel.setProperty("/nextRequestId", iNext + 1);
			oModel.refresh(true);
			return sId;
		}
	});
});
