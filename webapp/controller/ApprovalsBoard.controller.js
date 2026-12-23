sap.ui.define([
	"procurement/controller/BaseController",
	"sap/ui/core/Fragment",
	"sap/m/MessageToast"
], function (BaseController, Fragment, MessageToast) {
	"use strict";

	return BaseController.extend("procurement.controller.ApprovalsBoard", {

		onInit: function () {
			this.getRouter().getRoute("approvals").attachPatternMatched(this._onRouteMatched, this);
		},

		_onRouteMatched: function () {
			if (!this.guardOfficerOnly()) {
				return;
			}
			// No OData here at all. This view reads and writes one JSON array.
			this.getLocalModel().refresh(true);
		},

		// ---------- action sheet -------------------------------------------------

		onOpenActionSheet: function (oEvent) {
			const oButton = oEvent.getSource();

			// Remember which row the sheet was opened from.
			this._sActivePath = oButton.getBindingContext("local").getPath();

			this._getActionSheet().then(function (oSheet) {
				oSheet.openBy(oButton);
			});
		},

		_getActionSheet: function () {
			if (!this._pActionSheet) {
				this._pActionSheet = Fragment.load({
					id: this.getView().getId(),
					name: "procurement.view.fragment.ApprovalActionSheet",
					controller: this
				}).then(function (oSheet) {
					this.getView().addDependent(oSheet);
					return oSheet;
				}.bind(this));
			}
			return this._pActionSheet;
		},

		// ---------- decisions -----------------------------------------------------

		onApprove: function () {
			this._decide("Approved", "requestApproved");
		},

		onReject: function () {
			this._decide("Rejected", "requestRejected");
		},

		/**
		 * Writing status back into the model is the whole mechanism: the three
		 * tables are filtered views of one array, so the row moves tabs by
		 * itself and the dashboard KPI follows.
		 */
		_decide: function (sStatus, sToastKey) {
			if (!this._sActivePath) {
				return;
			}

			const oModel = this.getLocalModel();
			const sRequestId = oModel.getProperty(this._sActivePath + "/requestId");

			oModel.setProperty(this._sActivePath + "/status", sStatus);
			oModel.setProperty(this._sActivePath + "/decidedAt", new Date());
			oModel.setProperty(this._sActivePath + "/decidedBy", oModel.getProperty("/user/name"));
			oModel.refresh(true);

			MessageToast.show(this.getText(sToastKey, [sRequestId]));
			this._sActivePath = null;
		},

		// ---------- deliberate stub --------------------------------------------------

		onDownloadReport: function () {
			MessageToast.show(this.getText("exportComingSoon"));
		}
	});
});
