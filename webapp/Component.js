sap.ui.define(
  [
    "sap/ui/core/UIComponent",
    "sap/ui/Device",
    "sap/m/MessageBox",
    "sap/ui/core/util/MockServer",
    "procurement/model/models",
  ],
  function (UIComponent, Device, MessageBox, MockServer, models) {
    "use strict";

    return UIComponent.extend("procurement.Component", {
      metadata: {
        manifest: "json",
        interfaces: ["sap.ui.core.IAsyncContentCreation"],
      },

      init: function () {
        // Start in-browser MockServer automatically when hosted on GitHub Pages
        if (window.location.hostname.indexOf("github.io") !== -1) {
          this._initMockServer();
        }

        UIComponent.prototype.init.apply(this, arguments);

        this.setModel(models.createDeviceModel(), "device");
        this.setModel(models.createLocalModel(), "local");

        this._attachODataErrorHandling();

        this.getRouter().initialize();
      },

      _initMockServer: function () {
        var oMockServer = new MockServer({
          rootUri: "/v2/northwind/northwind.svc/",
        });

        MockServer.config({
          autoRespond: true,
          autoRespondAfter: 200,
        });

        var sPath = sap.ui.require.toUrl("procurement/localService/mainService");
        oMockServer.simulate(sPath + "/metadata.xml", {
          sMockdataBaseUrl: sPath + "/data",
          bGenerateMissingMockData: true,
        });

        oMockServer.start();
      },

      _attachODataErrorHandling: function () {
        var oModel = this.getModel();

        if (!oModel) {
          console.error("Default OData model not found.");
          return;
        }

        var fnShow = function (sMessage) {
          if (this._bErrorDialogOpen) {
            return;
          }

          this._bErrorDialogOpen = true;

          MessageBox.error(sMessage, {
            title: "Error",
            onClose: function () {
              this._bErrorDialogOpen = false;
            }.bind(this),
          });
        }.bind(this);

        oModel.attachMetadataFailed(
          function (oEvent) {
            var sMessage = "Metadata loading failed";
            var oResponse = oEvent.getParameter("response");

            if (oResponse) {
              if (oResponse.message) {
                sMessage = oResponse.message;
              }

              if (oResponse.responseText) {
                try {
                  var oError = JSON.parse(oResponse.responseText);

                  if (oError.error && oError.error.message) {
                    sMessage = oError.error.message;
                  }
                } catch (e) {
                  sMessage = oResponse.responseText;
                }
              }
            }

            fnShow(sMessage);
          }.bind(this)
        );

        oModel.attachRequestFailed(
          function (oEvent) {
            var sMessage = "Request failed";
            var oResponse = oEvent.getParameter("response");

            if (oResponse && oResponse.responseText) {
              try {
                var oError = JSON.parse(oResponse.responseText);

                if (oError.error && oError.error.message) {
                  sMessage = oError.error.message;
                }
              } catch (e) {
                sMessage = oResponse.responseText;
              }
            } else {
              sMessage =
                oEvent.getParameter("statusText") ||
                oEvent.getParameter("message") ||
                "Request failed";
            }

            fnShow(sMessage);
          }.bind(this)
        );
      },

      getContentDensityClass: function () {
        if (this._sContentDensityClass === undefined) {
          this._sContentDensityClass = Device.support.touch
            ? "sapUiSizeCozy"
            : "sapUiSizeCompact";
        }

        return this._sContentDensityClass;
      },
    });
  }
);
