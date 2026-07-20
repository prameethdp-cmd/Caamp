import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Password input with a show/hide toggle. Drop-in replacement for
 * <input type="password" /> — accepts every native input prop plus
 * `containerClassName` for the wrapper.
 */
const PasswordInput = forwardRef(function PasswordInput(
  { className = "input-field", containerClassName = "", toggleTestId, ...rest },
  ref
) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`relative ${containerClassName}`}>
      <input
        ref={ref}
        type={visible ? "text" : "password"}
        className={`${className} pr-11`}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        data-testid={toggleTestId || "password-visibility-toggle"}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        tabIndex={-1}
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#4B5866] transition hover:bg-[#EFEADF] hover:text-[#1A2530]"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
});

export default PasswordInput;
