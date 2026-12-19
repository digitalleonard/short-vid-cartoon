// THE PROPS. Build each once here; shots.ts puts them in place.
import type { PropKit } from "../../../kit/whiteface";
export const props = (k: PropKit) => ({ put: k.put, what: k.mark("?") });
export type Props = ReturnType<typeof props>;
