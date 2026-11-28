/**
 * What a form says when the service, not a field, refused it. `role="alert"` makes a screen reader read it out when it
 * appears, which is the only feedback a person who cannot see the page gets from a submit that went nowhere.
 */
export const FormError = ({ message }: { message: string }) => (
  <p role="alert" className="rounded-box border border-danger bg-surface px-3 py-2 text-sm text-danger">
    {message}
  </p>
)
