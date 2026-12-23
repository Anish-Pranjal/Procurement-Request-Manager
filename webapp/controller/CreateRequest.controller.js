sap.ui.define(
  [
    "procurement/controller/BaseController",
    "sap/ui/core/Fragment",
    "sap/ui/core/message/Message",
    "sap/ui/core/library",
    "sap/m/MessageBox",
  ],
  function (BaseController, Fragment, Message, coreLibrary, MessageBox) {
    "use strict";

    const ValueState = coreLibrary.ValueState;
    const MessageType = coreLibrary.MessageType;

    // Field id -> model path, so validation can drive both the control's
    // ValueState and the message target from one place.
    const FIELDS = {
      productCombo: "/form/productId",
      quantityInput: "/form/quantity",
      requiredByPicker: "/form/requiredBy",
      justificationArea: "/form/justification",
    };

    // Northwind's server-driven page size for Products.
    const PAGE_SIZE = 20;

    return BaseController.extend("procurement.controller.CreateRequest", {
      onInit: function () {
        const oRouter = this.getRouter();
        oRouter
          .getRoute("createRequest")
          .attachPatternMatched(this._onRouteMatched, this);
        oRouter
          .getRoute("createRequestForProduct")
          .attachPatternMatched(this._onRouteMatched, this);
      },

      _onRouteMatched: function (oEvent) {
        this._resetForm();

        const sProductId = oEvent.getParameter("arguments").productId;

        // Arriving from a product page pre-selects that product, so the two
        // screens feel like one flow.
        this._loadProducts().then(
          function () {
            if (sProductId) {
              this._preselectProduct(sProductId);
            }
          }.bind(this),
        );
      },

      // ---------- product suggestions -----------------------------------------

      /**
       * Northwind returns Products in pages of 20 with a __next link, and a V2
       * ODataListBinding does not follow it. Binding a ComboBox straight at
       * /Products would therefore offer only 20 of the 77 products, silently.
       * So the list is paged in full, once, into the local model.
       */
      _loadProducts: function () {
        if (this._pProducts) {
          return this._pProducts;
        }

        const oLocal = this.getLocalModel();
        const oOData = this.getOwnerComponent().getModel();
        const aAll = [];

        const fnPage = function (iSkip) {
          return new Promise(function (resolve, reject) {
            oOData.read("/Products", {
              urlParameters: {
                $expand: "Category",
                $orderby: "ProductName",
                $top: String(PAGE_SIZE),
                $skip: String(iSkip),
              },
              success: resolve,
              error: reject,
            });
          }).then(function (oData) {
            const aResults = oData.results || [];
            aResults.forEach(function (oProduct) {
              aAll.push({
                ProductID: oProduct.ProductID,
                ProductName: oProduct.ProductName,
                CategoryName: oProduct.Category
                  ? oProduct.Category.CategoryName
                  : "",
                UnitPrice: oProduct.UnitPrice,
              });
            });
            // A short page means the collection is exhausted.
            return aResults.length < PAGE_SIZE
              ? aAll
              : fnPage(iSkip + PAGE_SIZE);
          });
        };

        this._pProducts = fnPage(0)
          .then(function () {
            oLocal.setProperty("/products", aAll);
            oLocal.setProperty("/productsLoaded", true);
            return aAll;
          })
          .catch(
            function (oError) {
              oLocal.setProperty("/productsLoaded", true);
              this._pProducts = null; // let a later visit retry
              this.showError("errorProductList", [oError.message || ""]);
            }.bind(this),
          );

        return this._pProducts;
      },

      // ---------- form state -------------------------------------------------

      _resetForm: function () {
        const oModel = this.getLocalModel();

        oModel.setProperty("/form", {
          productId: null,
          productName: "",
          category: "",
          unitPrice: 0,
          quantity: 1,
          requiredBy: null,
          priority: "Medium",
          justification: "",
          requestedBy: oModel.getProperty("/user/name"),
        });

        this.byId("productCombo").setSelectedKey("");
        this.byId("productCombo").setValue("");
        this._clearValidation();

        // Snapshot for the dirty check.
        this._sPristine = JSON.stringify(oModel.getProperty("/form"));
      },

      _isDirty: function () {
        return (
          JSON.stringify(this.getLocalModel().getProperty("/form")) !==
          this._sPristine
        );
      },

      _preselectProduct: function (sProductId) {
        const oCombo = this.byId("productCombo");
        oCombo.setSelectedKey(String(sProductId));

        const oItem = oCombo.getSelectedItem();
        if (oItem) {
          this._applyProduct(oItem.getBindingContext("local"));
          // The pre-filled product is part of the pristine state, so
          // arriving here and leaving again does not count as dirty.
          this._sPristine = JSON.stringify(
            this.getLocalModel().getProperty("/form"),
          );
        }
      },

      _applyProduct: function (oContext) {
        if (!oContext) {
          return;
        }
        const oProduct = oContext.getObject();
        const oModel = this.getLocalModel();

        oModel.setProperty("/form/productId", oProduct.ProductID);
        oModel.setProperty("/form/productName", oProduct.ProductName);
        oModel.setProperty("/form/category", oProduct.CategoryName || "");
        oModel.setProperty("/form/unitPrice", oProduct.UnitPrice || 0);
      },

      // ---------- field events ------------------------------------------------

      onProductSelected: function (oEvent) {
        const oItem = oEvent.getParameter("selectedItem");
        if (oItem) {
          this._applyProduct(oItem.getBindingContext("local"));
        }
        this._clearFieldError("productCombo");
      },

      /**
       * Free text that matches nothing must not leave a stale product behind.
       */
      onProductChanged: function (oEvent) {
        const oCombo = oEvent.getSource();
        if (!oCombo.getSelectedItem()) {
          const oModel = this.getLocalModel();
          oModel.setProperty("/form/productId", null);
          oModel.setProperty("/form/productName", "");
          oModel.setProperty("/form/category", "");
          oModel.setProperty("/form/unitPrice", 0);
        }
      },

      onFieldChange: function (oEvent) {
        this._clearFieldError(oEvent.getSource().getId().split("--").pop());
      },

      // ---------- validation ---------------------------------------------------

      _clearValidation: function () {
        sap.ui.getCore().getMessageManager().removeAllMessages();
        Object.keys(FIELDS).forEach(
          function (sId) {
            const oControl = this.byId(sId);
            if (oControl && oControl.setValueState) {
              oControl.setValueState(ValueState.None);
              oControl.setValueStateText("");
            }
          }.bind(this),
        );
        this.byId("messagePopoverButton").setVisible(false);
      },

      _clearFieldError: function (sFieldId) {
        const oControl = this.byId(sFieldId);
        if (oControl && oControl.setValueState) {
          oControl.setValueState(ValueState.None);
        }
      },

      _addError: function (sFieldId, sTextKey) {
        const oControl = this.byId(sFieldId);
        const sText = this.getText(sTextKey);

        if (oControl && oControl.setValueState) {
          oControl.setValueState(ValueState.Error);
          oControl.setValueStateText(sText);
        }

        sap.ui
          .getCore()
          .getMessageManager()
          .addMessages(
            new Message({
              message: sText,
              type: MessageType.Error,
              additionalText: this.getText("validationFieldPrefix"),
              target: FIELDS[sFieldId],
              processor: this.getLocalModel(),
            }),
          );
      },

      /**
       * Every rule in one place. Returns true when the form may be submitted.
       */
      _validate: function () {
        this._clearValidation();

        const oForm = this.getLocalModel().getProperty("/form");
        const oToday = new Date();
        oToday.setHours(0, 0, 0, 0);

        if (!oForm.productId) {
          this._addError("productCombo", "vProductRequired");
        }
        if (!oForm.quantity || oForm.quantity < 1) {
          this._addError("quantityInput", "vQuantityMin");
        }
        if (!oForm.requiredBy) {
          this._addError("requiredByPicker", "vDateRequired");
        } else if (new Date(oForm.requiredBy).getTime() <= oToday.getTime()) {
          this._addError("requiredByPicker", "vDateFuture");
        }
        if (!oForm.justification || !oForm.justification.trim()) {
          this._addError("justificationArea", "vJustificationRequired");
        } else if (oForm.justification.length > 200) {
          this._addError("justificationArea", "vJustificationLength");
        }

        var oMessageManager = sap.ui.getCore().getMessageManager();

        const iCount = oMessageManager.getMessageModel().getData().length;

        this.byId("messagePopoverButton")
          .setVisible(iCount > 0)
          .setText(iCount > 0 ? String(iCount) : "");

        return iCount === 0;
      },

      // ---------- message popover -----------------------------------------------

      onOpenMessagePopover: function () {
        const oButton = this.byId("messagePopoverButton");
        this._getMessagePopover().then(function (oPopover) {
          oPopover.openBy(oButton);
        });
      },

      _getMessagePopover: function () {
        if (!this._pMessagePopover) {
          this._pMessagePopover = Fragment.load({
            id: this.getView().getId(),
            name: "procurement.view.fragment.MessagePopover",
            controller: this,
          }).then(
            function (oPopover) {
              this.getView().addDependent(oPopover);
              return oPopover;
            }.bind(this),
          );
        }
        return this._pMessagePopover;
      },

      // ---------- submit and cancel ----------------------------------------------

      onSubmit: function () {
        if (!this._validate()) {
          this.onOpenMessagePopover();
          return;
        }

        // Northwind is read-only, so this is where a POST would go. The
        // request is pushed onto the shared local array instead.
        const oForm = this.getLocalModel().getProperty("/form");
        const sId = this.addRequest({
          productId: oForm.productId,
          productName: oForm.productName,
          category: oForm.category,
          unitPrice: oForm.unitPrice,
          quantity: oForm.quantity,
          requiredBy: oForm.requiredBy,
          priority: oForm.priority,
          justification: oForm.justification.trim(),
        });

        MessageBox.success(this.getText("requestCreated", [sId]), {
          title: this.getText("submitSuccessTitle"),
          actions: [this.getText("viewOnBoard"), MessageBox.Action.CLOSE],
          emphasizedAction: this.getText("viewOnBoard"),
          onClose: function (sAction) {
            this._resetForm();
            if (sAction === this.getText("viewOnBoard") && this.isOfficer()) {
              this.getRouter().navTo("approvals");
            }
          }.bind(this),
        });
      },

      onCancel: function () {
        if (!this._isDirty()) {
          this._leave();
          return;
        }

        MessageBox.confirm(this.getText("confirmDiscard"), {
          title: this.getText("confirmDiscardTitle"),
          actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
          emphasizedAction: MessageBox.Action.OK,
          onClose: function (sAction) {
            if (sAction === MessageBox.Action.OK) {
              this._leave();
            }
          }.bind(this),
        });
      },

      _leave: function () {
        this._resetForm();
        this.navBack("dashboard");
      },

      onExit: function () {
        sap.ui.getCore().getMessageManager().removeAllMessages();
      },
    });
  },
);
