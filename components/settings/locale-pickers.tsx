"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { currencyCodes, currencyLabel, timeZoneLabel, timeZones } from "@/lib/locale";

interface PickerProps {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  className?: string;
}

function Picker({
  items,
  label,
  placeholder,
  empty,
  id,
  value,
  onValueChange,
  disabled,
  className,
  ...aria
}: PickerProps & {
  items: string[];
  label: (value: string) => string;
  placeholder: string;
  empty: string;
}) {
  return (
    <Combobox
      items={items}
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange(next);
      }}
      itemToStringLabel={label}
      disabled={disabled}
    >
      <ComboboxInput
        id={id}
        placeholder={placeholder}
        disabled={disabled}
        className={className ?? "h-10 w-full"}
        {...aria}
      />
      <ComboboxContent>
        <ComboboxEmpty>{empty}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {label(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

/** Searchable list of the currencies this browser can format. */
export function CurrencyPicker(props: PickerProps) {
  return (
    <Picker
      {...props}
      items={currencyCodes}
      label={currencyLabel}
      placeholder="Search currencies"
      empty="No currency matches."
    />
  );
}

/** Searchable list of IANA time zones. */
export function TimeZonePicker(props: PickerProps) {
  return (
    <Picker
      {...props}
      items={timeZones}
      label={timeZoneLabel}
      placeholder="Search time zones"
      empty="No time zone matches."
    />
  );
}
