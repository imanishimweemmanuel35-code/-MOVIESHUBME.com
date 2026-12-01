"use client";

import { FormEvent, useEffect, useState } from "react";
import { MessageCircle, Send } from "lucide-react";

type Comment = { id: string; author: string; message: string; createdAt: string | Date };

export default function MovieDiscussion({ movieId, title, initialComments }: { movieId: string; title: string; initialComments: Comment[] }) {
  const [comments, setComments] = useState(initialComments);
  const [author, setAuthor] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/movies/${movieId}/comments`, { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active) setComments(data.comments);
      } catch { /* Keep the messages already on screen if refresh fails. */ }
    };
    const timer = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [movieId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch(`/api/movies/${movieId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, message, website: (event.currentTarget.elements.namedItem("website") as HTMLInputElement)?.value ?? "" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not post your comment.");
      setComments((current) => [...current, data.comment].slice(-100));
      setMessage("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not post your comment.");
    } finally {
      setSending(false);
    }
  }

  return <section className="movie-discussion" aria-labelledby="movie-discussion-title">
    <div className="discussion-heading">
      <div className="discussion-heading-icon"><MessageCircle size={20}/></div>
      <div><h2 id="movie-discussion-title">Movie discussion</h2><p>Share your thoughts about {title} with other fans.</p></div>
      <span className="discussion-count">{comments.length} {comments.length === 1 ? "message" : "messages"}</span>
    </div>

    <div className="discussion-messages" role="log" aria-live="polite" aria-label="Movie discussion messages">
      {comments.length ? comments.map((comment) => <article className="discussion-message" key={comment.id}>
        <div className="discussion-avatar" aria-hidden="true">{comment.author.slice(0, 1).toUpperCase()}</div>
        <div className="discussion-bubble"><div className="discussion-message-meta"><b>{comment.author}</b><time dateTime={new Date(comment.createdAt).toISOString()}>{new Date(comment.createdAt).toLocaleString()}</time></div><p>{comment.message}</p></div>
      </article>) : <div className="discussion-empty"><MessageCircle size={22}/><p>No messages yet. Start the conversation!</p></div>}
    </div>

    <form className="discussion-form" onSubmit={submit}>
      <label className="discussion-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
      <div className="discussion-form-fields"><label><span>Your name</span><input value={author} onChange={(event) => setAuthor(event.target.value)} minLength={2} maxLength={40} required placeholder="Name"/></label>
        <label className="discussion-message-input"><span>Your message</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} required rows={2} placeholder="What did you think of the movie?"/></label>
        <button type="submit" disabled={sending || !author.trim() || !message.trim()} aria-label="Send message"><Send size={17}/>{sending ? "Sending…" : "Send"}</button>
      </div>
      <div className="discussion-form-footer">Be kind and keep the conversation about the movie.<span>{message.length}/500</span></div>
      {error && <p className="discussion-error" role="alert">{error}</p>}
    </form>
  </section>;
}
