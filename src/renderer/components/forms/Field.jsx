import { MenuItem, TextField } from "@mui/material";
/** Compact, consistently labelled MUI field shared by prototype forms. */
export function Field({ label, value, onChange, options, helperText, ...props }) {
  return (
    <TextField
      label={label}
      size="small"
      fullWidth
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      select={Boolean(options)}
      helperText={helperText}
      {...props}
    >
      {options &&
        Object.entries(options).map(([key, text]) => (
          <MenuItem key={key} value={key}>
            {text}
          </MenuItem>
        ))}
    </TextField>
  );
}
