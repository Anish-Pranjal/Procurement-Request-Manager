sap.ui.define([
    "sap/ui/core/util/MockServer"
], function (MockServer) {
    "use strict";

    return {
        init: function () {
            var oMockServer = new MockServer({
                rootUri: "/v2/northwind/northwind.svc/"
            });

            MockServer.config({
                autoRespond: true,
                autoRespondAfter: 200
            });

            var sPath = sap.ui.require.toUrl("procurement/localService/mainService");
            oMockServer.simulate(sPath + "/metadata.xml", {
                sMockdataBaseUrl: sPath + "/data",
                bGenerateMissingMockData: true
            });

            oMockServer.start();
        }
    };
});
