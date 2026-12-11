/** The parts of Google Identity Services we use. developers.google.com/identity/gsi/web/reference/js-reference */
interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    nonce: string;
    callback: (response: { credential: string }) => void;
    use_fedcm_for_prompt: boolean;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: { type: "standard"; theme: "outline"; size: "large"; shape: "pill"; text: "continue_with"; width: number },
  ): void;
  prompt(): void;
  cancel(): void;
}

interface Window {
  google?: { accounts: { id: GoogleIdentity } };
}
