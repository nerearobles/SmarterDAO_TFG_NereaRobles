import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

export default function TextInput({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  id,
  required = true,
  ...props
}) {
  const generatedId = useId();
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  const inputId = id || generatedId;
  return (
    <div className="field">
      {label && <label htmlFor={inputId}>{label}</label>}
      <div className={password ? "password-field" : undefined}>
        <input
          {...props}
          id={inputId}
          className="input"
          type={password && visible ? "text" : type}
          placeholder={placeholder}
          aria-label={label ? undefined : placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required={required}
        />
        {password && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-controls={inputId}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
    </div>
  );
}
