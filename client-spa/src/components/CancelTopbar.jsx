import ConfirmButton from "./ConfirmButton";
import { useNavigate } from "react-router-dom";
import { clearProjectDraft } from "../utils/projectDraft";

export default function CancelTopbar({ draftKeys, backTo }) {
  const navigate = useNavigate();

  function cancel() {
    clearProjectDraft(draftKeys);
    navigate("/projects", { replace: true });
  }

  return (
    <div className="ct-topbar">
      <button className="ct-link" onClick={() => navigate(backTo)}>
        ← {backTo === "/projects" ? "Dashboard" : "Back"}
      </button>
      <div style={{ flex: 1 }} />
      <ConfirmButton
        className="ct-link danger"
        title="Discard this draft?"
        description="This clears the information from all three steps and returns you to the dashboard."
        onConfirm={cancel}
      >
        Cancel
      </ConfirmButton>
    </div>
  );
}
