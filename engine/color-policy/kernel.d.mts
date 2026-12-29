// not Bend: TypeScript signature for the module emitted by Bend.
export type TokenWrite = { $: "TwWriteBase" | "TwWriteDark" | "TwKeepOld" };
export type ContrastVerdict = { $: "CvMissingTokens" | "CvPass" | "CvFailBase" | "CvFailDark" | "CvFailBoth" };
export type RotationVerdict = { $: "RvFirstIssue" | "RvPass" | "RvFailReused" | "RvFailResidue" | "RvFailTooClose" };

declare const colorPolicy: {
  token_write_action(in_dark_media: boolean, already_set: boolean): TokenWrite;
  contrast_verdict(
    base_tokens_ok: boolean,
    has_dark: boolean,
    dark_tokens_ok: boolean,
    base_pass: boolean,
    dark_pass: boolean,
  ): ContrastVerdict;
  contrast_passed(v: ContrastVerdict): boolean;
  rotation_verdict(has_priors: boolean, reused: boolean, has_residue: boolean, delta_e_ok: boolean): RotationVerdict;
  rotation_passed(v: RotationVerdict): boolean;
};

export default colorPolicy;
