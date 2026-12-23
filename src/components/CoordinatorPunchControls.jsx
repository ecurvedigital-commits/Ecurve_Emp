import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { Camera, Clock3, Loader2, LogOut, X } from "lucide-react";
import { punchInEmployee, punchOutEmployee } from "../service/api/attendance";
import { getMeetingCoordinatorAttendanceToday } from "../service/api/meetingCoordinator";

const imageDataToFile = (dataUrl, filename) => {
  const [metadata, encoded] = dataUrl.split(",");
  const mimeType = metadata.match(/data:(.*?);base64/)?.[1];
  if (!mimeType || !encoded) {
    throw new Error("Camera returned an invalid image.");
  }
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new File([bytes], filename, { type: mimeType });
};

// Used when the camera is blocked or missing so attendance can still be saved.
const createWhiteImageDataUrl = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 480;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create the fallback attendance image.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg");
};

const unwrapAttendance = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Unable to load attendance.");
  }
  return response?.data ?? null;
};

const CoordinatorPunchControls = ({ onChange }) => {
  const webcamRef = useRef(null);
  const [today, setToday] = useState(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState("");
  const [saving, setSaving] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    try {
      setToday(unwrapAttendance(await getMeetingCoordinatorAttendanceToday()));
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load attendance.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMeetingCoordinatorAttendanceToday()
      .then((response) => {
        if (active) {
          setToday(unwrapAttendance(response));
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load attendance.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const status = String(today?.status || "").toLowerCase();
  const isPunchedIn =
    status === "punched-in" ||
    (Boolean(today?.punchInTime) && !today?.punchOutTime);
  const isPunchedOut = status === "punched-out" || Boolean(today?.punchOutTime);
  const onLeave = today?.recordType === "leave";

  const start = (nextAction) => {
    setError("");
    setMessage("");
    setCameraUnavailable(false);
    setAction(nextAction);
  };

  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      const imageSource =
        webcamRef.current?.getScreenshot() || createWhiteImageDataUrl();
      const file = imageDataToFile(imageSource, `coordinator-${action}.jpg`);
      const formData = new FormData();
      formData.append("image", file);
      const response =
        action === "punch-in"
          ? await punchInEmployee(formData)
          : await punchOutEmployee(formData);
      if (response?.success === false) {
        throw new Error(response.message || "Attendance action failed.");
      }
      setMessage(
        response?.message ||
          (action === "punch-in" ? "Punch in successful." : "Punch out successful."),
      );
      setAction("");
      await refresh();
      onChange?.();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to update attendance.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {action && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                  Attendance
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {action === "punch-in" ? "Punch in" : "Punch out"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Capture your photo to record attendance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAction("")}
                aria-label="Close camera"
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {cameraUnavailable ? (
                <div
                  aria-label="Blank white attendance image will be used"
                  className="h-full w-full bg-white"
                />
              ) : (
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  videoConstraints={{ facingMode: "user" }}
                  className="h-full w-full object-cover"
                  onUserMediaError={() => setCameraUnavailable(true)}
                />
              )}
            </div>
            {error && (
              <p role="alert" className="mt-3 text-sm text-rose-600">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={submit}
              disabled={saving}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              {saving
                ? "Saving attendance..."
                : `Capture & ${action === "punch-in" ? "Punch In" : "Punch Out"}`}
            </button>
          </div>
        </div>
      )}

      <div className="flex shrink-0 items-center gap-2">
        {message && !action && (
          <span
            role="status"
            className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 md:inline"
          >
            {message}
          </span>
        )}
        {error && !action && (
          <span
            role="alert"
            className="hidden max-w-[14rem] truncate rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 md:inline"
            title={error}
          >
            {error}
          </span>
        )}
        <button
          type="button"
          onClick={() => start("punch-in")}
          disabled={loading || isPunchedIn || isPunchedOut || onLeave}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm"
        >
          <Clock3 className="h-4 w-4" />
          Punch In
        </button>
        <button
          type="button"
          onClick={() => start("punch-out")}
          disabled={loading || !isPunchedIn}
          className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Punch Out</span>
        </button>
      </div>
    </>
  );
};

export default CoordinatorPunchControls;
