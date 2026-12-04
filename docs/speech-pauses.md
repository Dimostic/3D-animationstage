# Pauses in generated speech

Open **Editing Panels > Speech & Captions > Generate Speech** locally on Windows.
Type the line, put the text cursor between words or after a sentence, set
**Pause duration (seconds)**, then click **Insert pause at cursor**. A visible
`[pause 1.5]` marker adds 1.5 seconds of silence when you Generate & Add. Edit
the number or remove the marker before generation to change it. You can use
several markers, each 0.1-30 seconds, up to 30 markers/120 seconds total.

Example: `Please listen [pause 1.5] before answering. [pause 2] Thank you.`
The duration is additional silence; a voice may also pause for punctuation.
Markers do not appear in the generated clip name or captions. Silence is encoded
in the portable recording, so it plays and exports on other computers without
requiring Windows speech there. Generation still requires the local Windows
voice service. Existing recordings are not rewritten by this control: generate
a revised line or import an externally edited recording to change their pauses.

In the recording's **Gesture rhythm & emphasis > Position, height & pauses**,
choose **Let arms return to rest** or **Keep arms ready in front**, then Apply
Speech. This also works with silent gaps in imported recordings. Short gaps
blend naturally; holding keeps a ready arm pose without invented speech beats.

Implementation uses escaped text and numeric SAPI silence tags, following
[Microsoft's silence markup](https://learn.microsoft.com/en-us/previous-versions/windows/desktop/ee431815(v=vs.85)).
Arbitrary user XML stays literal. The regression checks the requested silence
in decoded generated PCM, clean captions, portable saves and movie soundtracks,
plus cancellation and the normal speech/gesture tests.
