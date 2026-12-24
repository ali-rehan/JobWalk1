"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { persistor, store } from "@/store";
import OnlineSync from "@/components/OnlineSync";
import { registerAppServiceWorker } from "@/lib/registerServiceWorker";

function ServiceWorkerBoot() {
  useEffect(() => {
    registerAppServiceWorker();
  }, []);
  return null;
}

export default function StoreProvider({ children }) {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ServiceWorkerBoot />
        <OnlineSync />
        {children}
      </PersistGate>
    </Provider>
  );
}
