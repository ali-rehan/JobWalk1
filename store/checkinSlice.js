import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export const fetchProjectFromApi = createAsyncThunk(
  "checkin/fetchProject",
  async ({ pk, sk }, { rejectWithValue }) => {
    const response = await fetch("/api/checkin/project", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pk1: pk, sk1: sk }),
    });
    const data = await response.json();
    if (!response.ok) {
      return rejectWithValue(data.error || "Could not load project.");
    }
    return data.project;
  },
);

const initialState = {
  pkB64: null,
  skB64: null,
  dirB64: null,
  pk: null,
  sk: null,
  dir: null,
  project: null,
  person: null,
  isOnline: true,
  projectStatus: "idle",
  projectError: null,
  lastFetchedAt: null,
};

const checkinSlice = createSlice({
  name: "checkin",
  initialState,
  reducers: {
    setLinkContext(state, action) {
      const { pkB64, skB64, dirB64, pk, sk, dir } = action.payload;
      const keysChanged = (pk && pk !== state.pk) || (sk && sk !== state.sk);

      state.pkB64 = pkB64 ?? state.pkB64;
      state.skB64 = skB64 ?? state.skB64;
      state.dirB64 = dirB64 ?? state.dirB64;
      state.pk = pk ?? state.pk;
      state.sk = sk ?? state.sk;
      state.dir = dir ?? state.dir;

      if (
        keysChanged &&
        state.project?.dynamoKeys &&
        (state.project.dynamoKeys.pk1 !== pk || state.project.dynamoKeys.sk1 !== sk)
      ) {
        state.project = null;
        state.projectStatus = "idle";
        state.projectError = null;
      }
    },
    setPerson(state, action) {
      state.person = action.payload;
    },
    setOnline(state, action) {
      state.isOnline = action.payload;
    },
    clearCheckinState() {
      return { ...initialState };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProjectFromApi.pending, (state) => {
        state.projectStatus = "loading";
        state.projectError = null;
      })
      .addCase(fetchProjectFromApi.fulfilled, (state, action) => {
        state.projectStatus = "succeeded";
        state.project = action.payload;
        state.projectError = null;
        state.lastFetchedAt = new Date().toISOString();
      })
      .addCase(fetchProjectFromApi.rejected, (state, action) => {
        state.projectStatus = "failed";
        state.projectError = action.payload || action.error.message;
      });
  },
});

export const { setLinkContext, setPerson, setOnline, clearCheckinState } =
  checkinSlice.actions;

export default checkinSlice.reducer;
