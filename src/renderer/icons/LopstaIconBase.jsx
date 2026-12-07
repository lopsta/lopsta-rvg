import { Box } from "@mui/material";
import { Icon } from "@iconify/react";

/** Renders local Iconify data and accepts MUI icon sizing without runtime icon lookup. */
export function LopstaIconBase({ iconData, size, fontSize, ownerState: _ownerState, ...props }) {
  const iconSize = size ?? { small: 20, medium: 24, large: 35, inherit: "1em" }[fontSize] ?? 24;
  return (
    <Box
      component={Icon}
      icon={iconData}
      width={iconSize}
      height={iconSize}
      focusable="false"
      aria-hidden="true"
      {...props}
    />
  );
}
