import { useId, useRef } from "react";

export default function ConfirmButton({
  children,
  title,
  description,
  disabled,
  onConfirm,
  className = "btn green pill",
}) {
  const dialog = useRef(null);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        onClick={() => dialog.current.showModal()}
      >
        {children}
      </button>
      <dialog
        className="confirmation-dialog"
        ref={dialog}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
      >
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-description`}>{description}</p>
        <div className="row gap">
          <button
            className="btn pill"
            type="button"
            autoFocus
            onClick={() => dialog.current.close()}
          >
            Cancel
          </button>
          <button
            className="btn green pill"
            type="button"
            onClick={() => {
              dialog.current.close();
              onConfirm();
            }}
          >
            Confirm
          </button>
        </div>
      </dialog>
    </>
  );
}
