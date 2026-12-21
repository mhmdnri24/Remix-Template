import { themeQuartz } from "ag-grid-community";

export const fioriTheme = themeQuartz.withParams({
  backgroundColor: "#ffffff",
  foregroundColor: "#1d2d3e",

  // Header
  headerBackgroundColor: "#f5f8fc",
  headerTextColor: "#1d2d3e",
  headerFontSize: 13,
  headerFontWeight: 600,
  headerHeight: 38,

  // Row
  rowHeight: 36,
  fontSize: 13,
  fontFamily: '"72", "72full", Arial, Helvetica, sans-serif',

  // Zebra striping
  oddRowBackgroundColor: "#ecf8ff",

  // Border
  borderColor: "#e5e8eb",
  wrapperBorder: false,
  columnBorder: false,

  // Interaction
  rowHoverColor: "#e5f1fc",
  selectedRowBackgroundColor: "#d6eaff",

  // Checkbox
  checkboxCheckedBackgroundColor: "#0070f2",
  checkboxCheckedBorderColor: "#0070f2",

  cellHorizontalPaddingScale: 0.85,
});