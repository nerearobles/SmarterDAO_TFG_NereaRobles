import { UserRound } from "lucide-react";
import { useId, useRef, useState } from "react";
import { readProfilePhoto, validateProfilePhotoFile } from "../utils/profilePhoto";

export default function ProfilePhotoInput({
  value,
  onChange,
  onStatusChange,
  disabled = false,
  square = false,
}) {
  const input = useRef(null);
  const id = useId();
  const [status, setStatus] = useState({ reading: false, error: "" });

  function report(reading = false, error = "") {
    const next = { reading, error };
    setStatus(next);
    onStatusChange(next);
  }

  async function selectPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const error = validateProfilePhotoFile(file);
    if (error) return report(false, error);

    report(true);
    try {
      onChange(await readProfilePhoto(file));
      report();
    } catch (error) {
      report(false, error.message);
    }
  }

  return (
    <div className="avatar-block">
      <div className={square ? "avatar avatar-square" : "avatar"}>
        {value ? (
          <img
            src={value}
            alt="Profile photo preview"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <UserRound size={32} aria-label="No profile photo" />
        )}
      </div>
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/jpeg,image/png"
        onChange={selectPhoto}
        disabled={disabled || status.reading}
        hidden
      />
      <div className="row gap" style={{ marginTop: 12, flexWrap: "wrap" }}>
        <button
          className="btn pill outline"
          type="button"
          aria-controls={id}
          aria-describedby={`${id}-help`}
          disabled={disabled || status.reading}
          onClick={() => input.current.click()}
        >
          Choose photo
        </button>
        {(value || status.error) && (
          <button
            className="btn pill"
            type="button"
            disabled={disabled || status.reading}
            onClick={() => {
              onChange(null);
              report();
            }}
          >
            Remove photo
          </button>
        )}
      </div>
      <p className="avatar-help" id={`${id}-help`}>
        JPG or PNG, up to 2 MB. Saved when you submit the form.
      </p>
      {status.reading && <p role="status">Reading photo…</p>}
      {status.error && (
        <p className="feedback feedback-error" role="alert">
          {status.error}
        </p>
      )}
    </div>
  );
}
