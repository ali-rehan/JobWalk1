import { combineReducers, configureStore } from "@reduxjs/toolkit";
import {
  FLUSH,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  REHYDRATE,
  persistReducer,
  persistStore,
} from "redux-persist";
import createWebStorage from "redux-persist/lib/storage/createWebStorage";
import checkinReducer from "./checkinSlice";

function createPersistStorage() {
  if (typeof window === "undefined") {
    return {
      getItem() {
        return Promise.resolve(null);
      },
      setItem(_key, _value) {
        return Promise.resolve();
      },
      removeItem(_key) {
        return Promise.resolve();
      },
    };
  }
  return createWebStorage("local");
}

const persistConfig = {
  key: "contractor-checkin",
  storage: createPersistStorage(),
  whitelist: ["checkin"],
};

const rootReducer = combineReducers({
  checkin: checkinReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);
