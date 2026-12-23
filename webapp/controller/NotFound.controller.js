sap.ui.define([
	"procurement/controller/BaseController"
], function (BaseController) {
	"use strict";

	return BaseController.extend("procurement.controller.NotFound", {

		onBackToDashboard: function () {
			this.getRouter().navTo("dashboard", {}, true);
		}
	});
});
