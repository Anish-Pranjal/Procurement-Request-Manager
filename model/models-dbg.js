sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/Device"
], function (JSONModel, Device) {
	"use strict";

	/**
	 * Northwind is a read-only public service, so every record this app *creates*
	 * lives here instead: one JSON model, held in browser memory for the life of
	 * the page. View 4 writes into /requests, view 6 mutates it, view 1 counts it.
	 */
	function daysFromNow(iDays) {
		const oDate = new Date();
		oDate.setDate(oDate.getDate() + iDays);
		oDate.setHours(0, 0, 0, 0);
		return oDate;
	}

	return {

		createDeviceModel: function () {
			const oModel = new JSONModel(Device);
			oModel.setDefaultBindingMode("OneWay");
			return oModel;
		},

		createLocalModel: function () {
			const oModel = new JSONModel({

				user: {
					name: "Anish Pranjal Keshri",
					role: "Employee"
				},

				nav: {
					selectedKey: "dashboard",
					sideExpanded: true
				},

				kpi: {
					products: "0",
					suppliers: "0"
				},

				// FlexibleColumnLayout state for the supplier directory.
				fclLayout: "OneColumn",
				selectedSupplierId: null,
				fclActions: {
					fullScreenIcon: "",
					closeVisible: false
				},

				// Next id to hand out. Kept in the model so both the full form
				// (view 4) and the quick dialog (view 3) draw from one counter.
				nextRequestId: 5,

				// Northwind serves Products in server-driven pages of 20 and a V2
				// ODataListBinding will not follow the __next link, so a ComboBox
				// bound straight at /Products would only ever offer 20 of the 77.
				// View 4 pages the full list into here once instead.
				products: [],
				productsLoaded: false,

				// The form model behind view 4.
				form: {
					productId: null,
					productName: "",
					category: "",
					unitPrice: 0,
					quantity: 1,
					requiredBy: null,
					priority: "Medium",
					justification: "",
					requestedBy: "Anish Pranjal Keshri"
				},

				// Seeded so the Approvals Board and the dashboard KPIs have
				// something to show on a cold load. Remove for a truly empty start.
				requests: [
					{
						requestId: "PR-0001",
						productId: 1,
						productName: "Chai",
						category: "Beverages",
						unitPrice: 18,
						quantity: 40,
						requiredBy: daysFromNow(14),
						priority: "High",
						justification: "Pantry restock for the Q4 client programme.",
						requestedBy: "Anish Pranjal Keshri",
						status: "Pending",
						createdAt: daysFromNow(-3)
					},
					{
						requestId: "PR-0002",
						productId: 5,
						productName: "Chef Anton's Gumbo Mix",
						category: "Condiments",
						unitPrice: 21.35,
						quantity: 12,
						requiredBy: daysFromNow(32),
						priority: "Medium",
						justification: "Canteen menu refresh.",
						requestedBy: "Rahul Iyer",
						status: "Pending",
						createdAt: daysFromNow(-2)
					},
					{
						requestId: "PR-0003",
						productId: 14,
						productName: "Tofu",
						category: "Produce",
						unitPrice: 23.25,
						quantity: 8,
						requiredBy: daysFromNow(40),
						priority: "Low",
						justification: "Trial order for the vegetarian menu.",
						requestedBy: "Anish Pranjal Keshri",
						status: "Approved",
						createdAt: daysFromNow(-9)
					},
					{
						requestId: "PR-0004",
						productId: 38,
						productName: "Côte de Blaye",
						category: "Beverages",
						unitPrice: 263.5,
						quantity: 6,
						requiredBy: daysFromNow(21),
						priority: "High",
						justification: "Executive hospitality budget.",
						requestedBy: "Rahul Iyer",
						status: "Rejected",
						createdAt: daysFromNow(-6)
					}
				]
			});

			oModel.setDefaultBindingMode("TwoWay");
			oModel.setSizeLimit(500);
			return oModel;
		}
	};
});
