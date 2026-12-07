/**
 * Overlays (the study sheet, the highlight bar) register here so Android's
 * Back closes them first. The newest one wins; when none takes it, the app
 * steps back through its views.
 */
type Interceptor = () => boolean;

let interceptors: Interceptor[] = [];

export function pushBackInterceptor(run: Interceptor): () => void {
  interceptors = [...interceptors, run];
  return () => {
    interceptors = interceptors.filter((fn) => fn !== run);
  };
}

/** Runs the newest interceptor that takes the press; true when one did. */
export function runBackInterceptors(): boolean {
  for (const run of [...interceptors].reverse()) {
    if (run()) return true;
  }
  return false;
}
