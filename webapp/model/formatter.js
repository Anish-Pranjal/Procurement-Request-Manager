sap.ui.define([
	"sap/ui/core/library",
	"sap/ui/core/format/NumberFormat",
	"sap/ui/core/format/DateFormat"
], function (coreLibrary, NumberFormat, DateFormat) {
	"use strict";

	const ValueState = coreLibrary.ValueState;

	// Northwind stores country names, but a few are abbreviations.
	const COUNTRY_LABELS = {
		"UK": "United Kingdom",
		"USA": "United States",
		"UAE": "United Arab Emirates",
		"NL": "Netherlands"
	};

	function toDate(vValue) {
		if (!vValue) {
			return null;
		}
		return vValue instanceof Date ? vValue : new Date(vValue);
	}

	/**
	 * Every display transformation in the app lives here. Controllers never
	 * format — they read, write and navigate.
	 */
	const formatter = {

		// ---------- stock ----------------------------------------------------

		formatStockStatus: function (iUnits) {
			const iStock = parseInt(iUnits, 10) || 0;
			if (iStock === 0) {
				return this.getResourceBundle().getText("stockOut");
			}
			if (iStock <= 20) {
				return this.getResourceBundle().getText("stockLow");
			}
			return this.getResourceBundle().getText("stockIn");
		},

		formatStockState: function (iUnits) {
			const iStock = parseInt(iUnits, 10) || 0;
			if (iStock === 0) {
				return ValueState.Error;
			}
			if (iStock <= 20) {
				return ValueState.Warning;
			}
			return ValueState.Success;
		},

		// ---------- numbers and dates ---------------------------------------

		formatCurrency: function (vPrice) {
			if (vPrice === null || vPrice === undefined || vPrice === "") {
				return "";
			}
			return NumberFormat.getCurrencyInstance({
				currencyCode: false,
				showMeasure: true
			}).format(parseFloat(vPrice), "USD");
		},

		formatDate: function (vDate) {
			const oDate = toDate(vDate);
			if (!oDate || isNaN(oDate.getTime())) {
				return "";
			}
			return DateFormat.getDateInstance({ style: "medium" }).format(oDate);
		},

		formatDiscount: function (vDiscount) {
			const fDiscount = parseFloat(vDiscount) || 0;
			if (fDiscount === 0) {
				return this.getResourceBundle().getText("discountNone");
			}
			return NumberFormat.getPercentInstance({ maxFractionDigits: 0 }).format(fDiscount);
		},

		formatCountry: function (sCountry) {
			if (!sCountry) {
				return "";
			}
			return COUNTRY_LABELS[sCountry] || sCountry;
		},

		// ---------- request priority and status ------------------------------

		formatPriorityState: function (sPriority) {
			switch (sPriority) {
				case "High":
					return ValueState.Error;
				case "Medium":
					return ValueState.Warning;
				default:
					return ValueState.None;
			}
		},

		formatPriorityText: function (sPriority) {
			if (!sPriority) {
				return "";
			}
			return this.getResourceBundle().getText("priority" + sPriority);
		},

		formatStatusState: function (sStatus) {
			switch (sStatus) {
				case "Approved":
					return ValueState.Success;
				case "Rejected":
					return ValueState.Error;
				default:
					return ValueState.Warning;
			}
		},

		// ---------- derived display values -----------------------------------

		/**
		 * The RatingIndicator on the product page is a proxy for availability,
		 * not real data: stock is mapped onto a 0-5 scale.
		 */
		ratingFromStock: function (iUnits) {
			const iStock = parseInt(iUnits, 10) || 0;
			if (iStock === 0) {
				return 0;
			}
			if (iStock <= 10) {
				return 1;
			}
			if (iStock <= 20) {
				return 2;
			}
			if (iStock <= 40) {
				return 3;
			}
			if (iStock <= 80) {
				return 4;
			}
			return 5;
		},

		// ---------- counts over the local request array -----------------------
		// Bound to the whole array so they re-evaluate whenever it is refreshed.

		countByStatus: function (aRequests, sStatus) {
			if (!Array.isArray(aRequests)) {
				return 0;
			}
			return aRequests.filter(function (oRequest) {
				return oRequest.status === sStatus;
			}).length;
		},

		// The consumers of these are string properties (IconTabFilter count,
		// NumericContent value), so they hand back strings rather than numbers.
		countPending: function (aRequests) {
			return String(formatter.countByStatus(aRequests, "Pending"));
		},

		countApproved: function (aRequests) {
			return String(formatter.countByStatus(aRequests, "Approved"));
		},

		countRejected: function (aRequests) {
			return String(formatter.countByStatus(aRequests, "Rejected"));
		},

		countApprovedThisMonth: function (aRequests) {
			if (!Array.isArray(aRequests)) {
				return "0";
			}
			const oNow = new Date();
			return String(aRequests.filter(function (oRequest) {
				if (oRequest.status !== "Approved") {
					return false;
				}
				const oCreated = toDate(oRequest.createdAt);
				return !!oCreated &&
					oCreated.getMonth() === oNow.getMonth() &&
					oCreated.getFullYear() === oNow.getFullYear();
			}).length);
		},

		hasPending: function (aRequests) {
			return formatter.countByStatus(aRequests, "Pending") > 0;
		},

		pendingStripText: function (aRequests) {
			const iCount = formatter.countByStatus(aRequests, "Pending");
			return this.getResourceBundle().getText(
				iCount === 1 ? "pendingStripOne" : "pendingStripMany",
				[iCount]
			);
		},

		pendingValueColor: function (aRequests) {
			return formatter.countByStatus(aRequests, "Pending") > 0 ? "Critical" : "Neutral";
		}
	};

	return formatter;
});
