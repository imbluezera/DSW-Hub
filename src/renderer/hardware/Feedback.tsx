import { useHardware } from "./HardwareProvider";
export function Feedback() {
  const h = useHardware();
  return (
    <>
      {h.error && (
        <div className="notice error" role="alert">
          {h.error}
        </div>
      )}
      {h.notice && (
        <div className="notice success" role="status">
          {h.notice}
        </div>
      )}
    </>
  );
}
