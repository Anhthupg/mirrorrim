// Registries for image adjustments. A new control = a new entry here; the panel builds its sliders from these.
//
// CAM_CONTROLS: settings changed ON THE CAMERA (MediaStreamTrack.applyConstraints). They change the picture
// itself, so they also change the recordings and what YOLO sees. Only the ones a given webcam reports in
// getCapabilities() are shown. "mode" = the auto/manual switch a manual value needs (set to "manual" with it).
export const CAM_CONTROLS = [
  { id: "exposureMode", kind: "mode", key: "c_exposure_mode" },
  { id: "exposureCompensation", kind: "range", key: "c_exposure_comp" },
  { id: "exposureTime", kind: "range", key: "c_exposure_time", mode: "exposureMode" },
  { id: "brightness", kind: "range", key: "c_brightness" },
  { id: "contrast", kind: "range", key: "c_contrast" },
  { id: "saturation", kind: "range", key: "c_saturation" },
  { id: "sharpness", kind: "range", key: "c_sharpness" },
  { id: "whiteBalanceMode", kind: "mode", key: "c_wb_mode" },
  { id: "colorTemperature", kind: "range", key: "c_color_temp", mode: "whiteBalanceMode" },
  { id: "focusMode", kind: "mode", key: "c_focus_mode" },
  { id: "focusDistance", kind: "range", key: "c_focus_dist", mode: "focusMode" },
  { id: "zoom", kind: "range", key: "c_zoom" },
];

// VIEW_FILTERS: change only how a view LOOKS on screen (CSS filter). Always available, never touch recordings.
export const VIEW_FILTERS = [
  { id: "bright", key: "f_bright", min: 50, max: 200, step: 5, def: 100 },
  { id: "contrast", key: "f_contrast", min: 50, max: 200, step: 5, def: 100 },
];

export const defaultAdjust = () => Object.fromEntries(VIEW_FILTERS.map((f) => [f.id, f.def]));
