// Blog posts for sallitna.online: write, edit, publish/unpublish, delete. Reading uses admin-only doors
// (drafts must stay hidden from the public); the website itself reads published posts directly, no admin needed.

import { useEffect, useState } from 'react';

import { formatDate } from '../format';
import { rpc, type BlogPost } from '../supabase';
import { text } from '../text';

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

export function BlogPage({ notify }: { notify: (message: string) => void }) {
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<BlogPost | 'new' | null>(null);

  const load = async () => {
    setFailed(false);
    try {
      setPosts(await rpc<BlogPost[]>('admin_list_blog_posts'));
    } catch {
      setFailed(true);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const togglePublish = async (post: BlogPost) => {
    try {
      await rpc('admin_set_blog_post_published', { target: post.id, published: !post.published });
      notify(text.done);
      load();
    } catch (error) {
      notify(`${text.actionFailed}: ${(error as Error).message}`);
    }
  };

  const remove = async (post: BlogPost) => {
    if (!window.confirm(text.confirmDeletePost(post.title))) return;
    try {
      await rpc('admin_delete_blog_post', { target: post.id });
      notify(text.done);
      load();
    } catch (error) {
      notify(`${text.actionFailed}: ${(error as Error).message}`);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{text.navBlog}</h1>
          <div className="muted">{text.blogBody}</div>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setEditing('new')}>
            + {text.addPost}
          </button>
        </div>
      </div>

      {failed && <p className="error">{text.loadFailed}</p>}
      {!posts && !failed && <p className="muted">{text.loading}</p>}

      {posts && (
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>{text.fieldTitle}</th>
                <th>{text.colStatus}</th>
                <th>{text.colCreated}</th>
                <th>{text.colActions}</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id}>
                  <td>
                    <strong>{post.title}</strong>
                    <div className="muted small-text ltr">{post.slug}</div>
                  </td>
                  <td>
                    <span className={`badge ${post.published ? 'admin' : ''}`}>
                      {post.published ? text.statusPublished : text.statusDraft}
                    </span>
                  </td>
                  <td>{formatDate(post.created_at)}</td>
                  <td>
                    <div className="actions">
                      <button className="btn ghost small" onClick={() => setEditing(post)}>
                        {text.edit}
                      </button>
                      <button className="btn ghost small" onClick={() => togglePublish(post)}>
                        {post.published ? text.unpublish : text.publish}
                      </button>
                      <button className="btn danger small" onClick={() => remove(post)}>
                        {text.remove}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {posts.length === 0 && <p className="muted empty-note">{text.noPosts}</p>}
        </div>
      )}

      {editing && (
        <PostEditor
          post={editing === 'new' ? null : editing}
          notify={notify}
          onSaved={load}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function PostEditor({
  post,
  notify,
  onSaved,
  onClose,
}: {
  post: BlogPost | null;
  notify: (message: string) => void;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!post);

  const save = async (publish?: boolean) => {
    setBusy(true);
    try {
      const id = await rpc<string>('admin_save_blog_post', {
        p: { id: post?.id ?? null, title: title.trim(), slug: slug.trim(), excerpt: excerpt.trim(), content },
      });
      if (publish !== undefined) await rpc('admin_set_blog_post_published', { target: id, published: publish });
      notify(text.done);
      onSaved();
      onClose();
    } catch (error) {
      notify(`${text.actionFailed}: ${(error as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-wide card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <h2>{post ? text.editPostTitle : text.newPostTitle}</h2>

        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim() && slug.trim() && content.trim()) save(post?.published);
          }}>
          <label className="span-2">
            <span className="muted">{text.fieldTitle}</span>
            <input
              className="input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              required
            />
          </label>

          <label className="span-2">
            <span className="muted">{text.fieldSlug}</span>
            <input
              className="input ltr"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              required
            />
            <span className="muted small-text">{text.slugHint}</span>
          </label>

          <label className="span-2">
            <span className="muted">{text.fieldExcerpt}</span>
            <textarea className="input" rows={2} maxLength={300} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          </label>

          <label className="span-2">
            <span className="muted">{text.fieldContent}</span>
            <textarea className="input" rows={14} value={content} onChange={(e) => setContent(e.target.value)} required />
          </label>

          <div className="actions span-2">
            <button className="btn ghost" type="button" onClick={onClose} disabled={busy}>
              {text.cancel}
            </button>
            <button className="btn ghost" type="submit" disabled={busy}>
              {text.save}
            </button>
            <button className="btn" type="button" disabled={busy} onClick={() => save(true)}>
              {text.publish}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
