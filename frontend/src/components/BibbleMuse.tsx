import './BibbleMuse.css'

export type MuseMood =
  | 'idle'
  | 'email'
  | 'password'
  | 'error'
  | 'success'
  | 'attentive'
  | 'curious'
  | 'thinking'
  | 'mischievous'
  | 'caught'
  | 'innocent'
  | 'confused'
  | 'sneaking'
  | 'suspicious'

type BibbleMuseProps = {
  mood?: MuseMood
  variant?: 'auth' | 'workspace'
}


function BibbleMuse({ mood = 'idle', variant = 'auth' }: BibbleMuseProps) {
  const isWorkspace = variant === 'workspace'



  const captions: Record<MuseMood, string> = {
    idle: 'little thoughts become big stories',
    email: 'new friend!!! ♡',
    password: 'your secrets are safe with me',
    error: 'oops... let’s try again',
    success: 'a new adventure awaits!',
    attentive: 'hmm... I’m listening',
    curious: 'oh? tell me more',
    thinking: 'give me a little moment...',
    mischievous: 'hehe... I have an idea',
    caught: 'who, me? I watched nothing!',
    innocent: 'I am watching nothing... just admiring the typing',
    confused: 'wait... what happened?',
    sneaking: 'just a little peek... 👀',
    suspicious: 'hmm... whose account is this? 🤨',
  }


  return (
    <div
      className={`bibble-muse-scene mood-${mood} muse-${variant}`}
      aria-hidden="true"
    >
      {!isWorkspace && (
        <>
          <div className="muse-spark muse-spark-1">✦</div>
          <div className="muse-spark muse-spark-2">✧</div>
          <div className="muse-spark muse-spark-3">·</div>
          <div className="muse-spark muse-spark-4">✦</div>

          <div className="muse-floating-note muse-note-one">
            <span>once upon</span>
            <span>an idea...</span>
          </div>

          <div className="muse-floating-note muse-note-two">
            <span>dream</span>
            <span className="note-heart">♡</span>
          </div>

          <div className="muse-orbit orbit-one" />
          <div className="muse-orbit orbit-two" />
        </>
      )}


      <div className="muse-desk">
        {!isWorkspace && (
          <div className="muse-paper">
            <div className="paper-lines">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="paper-doodle">♡</div>
          </div>
        )}


        {/* Exactly ONE mascot character. */}
        <div className="muse-character">
          <div className="muse-shadow" />

          <div className="muse-body">
            <div className="muse-blush blush-left" />
            <div className="muse-blush blush-right" />

            <div className="muse-eyes">
              <span className="muse-eye eye-left">
                <span className="eye-pupil" />
              </span>
              <span className="muse-eye eye-right">
                <span className="eye-pupil" />
              </span>
            </div>

            <div className="muse-mouth" />
            <div className="muse-arm arm-left" />
            <div className="muse-arm arm-right" />
          </div>


          <div className="muse-feet">
            <span />
            <span />
          </div>


          {!isWorkspace && (
            <div className="muse-pencil">
              <div className="pencil-wood" />
              <div className="pencil-body" />
              <div className="pencil-band" />
              <div className="pencil-eraser" />
            </div>
          )}


          {/* Cup is attached to the character so it moves with her. */}
          {!isWorkspace && (
            <div className="muse-teacup">
              <div className="cup-top" />
              <div className="cup-body">
                <span>♡</span>
              </div>
              <div className="cup-handle" />
            </div>
          )}
        </div>


        {!isWorkspace && (
          <div className="muse-book">
            <div className="book-cover">
              <span className="book-flower">✿</span>
              <span className="book-title">
                little
                <br />
                ideas
              </span>
            </div>
            <div className="book-pages" />
          </div>
        )}
      </div>


      {!isWorkspace && (
        <div className="muse-caption">
          <span className="caption-dot" />
          <span className="caption-text">{captions[mood]}</span>
        </div>
      )}
    </div>
  )
}


export default BibbleMuse
