
import { useEffect, useMemo, useRef, useState } from "react";

export type SearchSelectOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

type SearchSelectProps = {
  options: SearchSelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, option: SearchSelectOption | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  required?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  clearable?: boolean;
  name?: string;
  className?: string;
};

export function SearchSelect({
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Pilih data...",
  searchPlaceholder = "Cari...",
  disabled = false,
  required = false,
  errorMessage,
  emptyMessage = "Data tidak ditemukan",
  clearable = true,
  name,
  className = "",
}: SearchSelectProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [internalValue, setInternalValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedValue = value !== undefined ? value : internalValue;

  const compactInput = className.includes("compact")
    ? "!h-[26px] !min-h-0 !py-0 !text-[13px]"
    : "";

  const selectedOption = options.find(
    (option) => option.value === selectedValue
  );

  const filteredOptions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return options;

    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(keyword) ||
        option.value.toLowerCase().includes(keyword) ||
        option.description?.toLowerCase().includes(keyword)
    );
  }, [options, search]);

  const updateValue = (nextValue: string) => {
    if (value === undefined) {
      setInternalValue(nextValue);
    }

    const option =
      options.find((item) => item.value === nextValue) ?? null;

    onChange?.(nextValue, option);
    setSearch("");
    setOpen(false);
    setActiveIndex(0);
  };

  const handleOpen = () => {
    if (disabled) return;

    setSearch("");
    setActiveIndex(0);
    setOpen(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (!open) {
        handleOpen();
        return;
      }

      setActiveIndex((prev) =>
        Math.min(prev + 1, filteredOptions.length - 1)
      );
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    }

    if (event.key === "Enter" && open) {
      event.preventDefault();

      const option = filteredOptions[activeIndex];

      if (option && !option.disabled) {
        updateValue(option.value);
      }
    }

    if (event.key === "Escape") {
      setOpen(false);
      setSearch("");
    }
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  return (
    <div ref={rootRef} className={`relative w-full ${className}`}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-invalid={!!errorMessage}
          autoComplete="off"
          required={required}
          disabled={disabled}
          placeholder={open ? searchPlaceholder : placeholder}
          value={open ? search : selectedOption?.label ?? ""}
          className={`field w-full pr-[64px] ${compactInput} ${
            errorMessage ? "!border-[#bb0000]" : ""
          } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
          onFocus={handleOpen}
          onClick={handleOpen}
          onChange={(event) => {
            setSearch(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />

        {name && (
          <input
            type="hidden"
            name={name}
            value={selectedValue}
          />
        )}

        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {clearable && selectedValue && !disabled && (
            <button
              type="button"
              aria-label="Clear selection"
              className="w-7 h-7 flex items-center justify-center rounded-md text-[#556b82] hover:bg-[#f0f2f4] hover:text-[#1d2d3e]"
              onClick={(event) => {
                event.stopPropagation();
                updateValue("");
                inputRef.current?.focus();
              }}
            >
              <span className="text-lg leading-none">×</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Toggle options"
            className="w-7 h-7 flex items-center justify-center rounded-md text-[#556b82] hover:bg-[#f0f2f4] disabled:opacity-50"
            onClick={() => {
              if (open) {
                setOpen(false);
                setSearch("");
              } else {
                handleOpen();
              }
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`transition-transform duration-150 ${
                open ? "rotate-180" : ""
              }`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>

      {open && !disabled && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-[#89919a] rounded-xl shadow-lg overflow-hidden">
          <div className="max-h-[280px] overflow-y-auto py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => {
                const selected = option.value === selectedValue;
                const active = index === activeIndex;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={option.disabled}
                    className={`w-full text-left px-3 py-2.5 flex flex-col transition-colors ${
                      option.disabled
                        ? "opacity-40 cursor-not-allowed"
                        : "cursor-pointer"
                    } ${
                      active
                        ? "bg-[#ebf8ff]"
                        : "hover:bg-[#f5f6f7]"
                    } ${
                      selected ? "text-[#0070f2]" : "text-[#1d2d3e]"
                    }`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (!option.disabled) {
                        updateValue(option.value);
                      }
                    }}
                  >
                    <span className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium">{option.label}</span>

                      {selected && (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="m5 12 4 4L19 6" />
                        </svg>
                      )}
                    </span>

                    {option.description && (
                      <span className="text-xs text-[#556b82] mt-0.5">
                        {option.description}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-5 text-center text-sm text-[#556b82]">
                {emptyMessage}
              </div>
            )}
          </div>

          <div className="border-t border-[#e5eaf0] px-3 py-2 bg-[#fafafa]">
            <span className="text-[11px] text-[#89919a]">
              {filteredOptions.length} data ditemukan
            </span>
          </div>
        </div>
      )}

      {errorMessage && (
        <p className="text-xs text-[#bb0000] mt-1">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
