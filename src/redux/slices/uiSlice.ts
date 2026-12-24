import { createSlice } from "@reduxjs/toolkit";

const uiSlice = createSlice({
  name: "ui",
  initialState: { mobileMenuOpen: false, bagOpen: false },
  reducers: {
    toggleMobileMenu(state) {
      state.mobileMenuOpen = !state.mobileMenuOpen;
    },
    closeMobileMenu(state) {
      state.mobileMenuOpen = false;
    },
    openBag(state) {
      state.bagOpen = true;
      state.mobileMenuOpen = false;
    },
    closeBag(state) {
      state.bagOpen = false;
    },
  },
});

export const { toggleMobileMenu, closeMobileMenu, openBag, closeBag } = uiSlice.actions;
export default uiSlice.reducer;
