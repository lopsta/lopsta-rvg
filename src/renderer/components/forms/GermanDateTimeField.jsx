import { useState } from "react";
import { isIsoMinuteDateTime } from "@lopsta/rvg";
import { Field } from "./Field.jsx";

/** German input and display, with local ISO minutes retained in the form model. */
export function GermanDateTimeField({ value = "", onChange, defaultTime, helperText, ...props }) {
  // Keep typed text while editing so adding an optional time does not move the caret
  // or insert the default time into the user's input.
  const [edited, setEdited] = useState(null);
  const displayValue =
    edited?.value === value
      ? edited.input
      : value.replace(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/, "$3.$2.$1 $4:$5");
  const invalid = Boolean(value) && !isIsoMinuteDateTime(value);
  const formatHint = defaultTime ? "TT.MM.JJJJ · Uhrzeit HH:mm optional" : "TT.MM.JJJJ HH:mm";
  return (
    <Field
      {...props}
      value={displayValue}
      placeholder={defaultTime ? "TT.MM.JJJJ" : "TT.MM.JJJJ HH:mm"}
      error={invalid}
      helperText={
        invalid
          ? `Bitte ein gültiges Datum${defaultTime ? "" : " mit Uhrzeit"} eingeben: ${formatHint}`
          : helperText
            ? `${helperText} · ${formatHint}`
            : formatHint
      }
      onChange={(input) => {
        let nextValue = input.replace(
          /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})$/,
          "$3-$2-$1T$4:$5",
        );
        if (defaultTime && /^\d{2}\.\d{2}\.\d{4}$/.test(input.trim())) {
          nextValue = input
            .trim()
            .replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, `$3-$2-$1T${defaultTime}`);
        }
        setEdited({ input, value: nextValue });
        onChange(nextValue);
      }}
    />
  );
}
