import React, { useEffect, useRef } from "react";
export function submit(api, op, id) {
  return (ev) => {
    ev.preventDefault();
    api({ ...Object.fromEntries(new FormData(ev.currentTarget)), op, id });
  };
}
function Field({
  label,
  name,
  value,
  type = "text",
  options,
  readOnly = false,
}) {
  return (
    <label>
      {label}
      {options ? (
        <select name={name} defaultValue={value}>
          {options.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value}
          readOnly={readOnly}
        />
      )}
    </label>
  );
}
export function Login({ api, demo }) {
  return (
    <form className="panel login" onSubmit={submit(api, "login")}>
      <h2>Sign in</h2>
      <Field label="Email" name="email" type="email" />
      <Field label="Password" name="password" type="password" />
      <button className="primary">Sign in</button>
      {demo && (
        <button
          type="button"
          onClick={() =>
            api({ op: "login", preview: true, email: "admin@example.com" })
          }
        >
          Open demo
        </button>
      )}
    </form>
  );
}
export function Settings({ api, x }) {
  return (
    <form className="panel pad" onSubmit={submit(api, "settings")}>
      <Field label="Site name" name="title" value={x.name} />
      <Field label="Description" name="description" value={x.description} />
      <Field label="Accent" name="color" value={x.color} type="color" />
      <Field
        label="Content types (comma separated)"
        name="types"
        value={x.types}
      />
      <Field
        label="Site layout"
        name="layout"
        options={["Grid", "List"]}
        value={x.layout}
      />
      <button className="primary">Save settings</button>
    </form>
  );
}
export function Editor({ modal, close, s, api, can, remove }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const { op, x = {} } = modal,
    post = op === "post",
    role = op === "role",
    ro =
      post &&
      (!can("Write") ||
        (!!x.id &&
          !can("Publish") &&
          (x.author !== s.me || x.status === "Published")));
  const types = [
    ...new Set(
      [...s.settings.types.split(",").map((t) => t.trim()), x.type].filter(
        Boolean,
      ),
    ),
  ];
  return (
    <dialog ref={ref} onCancel={close}>
      <form onSubmit={submit(api, op, x.id)}>
        <h2>
          {role
            ? "Role permissions"
            : (ro ? "View " : x.id ? "Edit " : "New ") +
              (post ? "content" : "user")}
        </h2>
        <fieldset disabled={ro}>
          <Field
            label={post ? "Title" : "Name"}
            name="title"
            value={post ? x.title : x.name}
            readOnly={role && !!x.name}
          />
          {post ? (
            <>
              <Field label="Type" name="type" options={types} value={x.type} />
              <Field
                label="Status"
                name="status"
                options={
                  can("Publish") || ro
                    ? ["Draft", "In review", "Published"]
                    : ["Draft", "In review"]
                }
                value={x.status}
              />
              <label>
                Cover image
                <select name="image" defaultValue={x.image}>
                  <option value="">None</option>
                  {s.media.map((m) => (
                    <option key={m.id} value={m.url}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Body
                <textarea name="body" rows={8} defaultValue={x.body} />
              </label>
            </>
          ) : role ? (
            s.roles.Admin.map((p) => (
              <label key={p}>
                <input
                  name={p}
                  type="checkbox"
                  defaultChecked={x.name ? s.roles[x.name].includes(p) : false}
                />{" "}
                {p}
              </label>
            ))
          ) : (
            <>
              <Field label="Email" name="email" type="email" value={x.email} />
              <Field
                label={
                  "Password (12+ characters)" +
                  (x.id ? " — leave blank to keep" : "")
                }
                name="password"
                type="password"
              />
              <Field
                label="Role"
                name="role"
                options={Object.keys(s.roles)}
                value={x.role || "Author"}
              />
              <label>
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={x.active !== false}
                />{" "}
                Active
              </label>
            </>
          )}
        </fieldset>
        <div className="row">
          {post && x.id && !ro && can("Delete") && (
            <button type="button" onClick={() => remove("delete", x.id)}>
              Delete
            </button>
          )}
          <div className="push" />
          <button type="button" onClick={close}>
            Close
          </button>
          {!ro && <button className="primary">Save</button>}
        </div>
      </form>
    </dialog>
  );
}
