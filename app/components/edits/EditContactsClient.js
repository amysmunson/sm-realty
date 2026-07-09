// Edit Contact Requests Client Component

"use client";

import { useEffect, useState, useRef } from "react";
import { setComponentUnsaved } from "@/lib/unsavedClient";
import { useRouter } from "next/navigation";
import { selectRows, updateRows, deleteRows } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { useCurrentUserId } from "@/lib/useCurrentUserId";

const EDITABLE_FIELDS = ["name", "email", "phone", "message", "open"];

function toNullableText(value) {
    if (value === "" || value === null || value === undefined) {
        return null;
    }

    return String(value);
}

function normalizeRequest(request) {
    return {
        name: toNullableText(request.name),
        email: toNullableText(request.email),
        phone: toNullableText(request.phone),
        message: toNullableText(request.message),
        open: Boolean(request.open),
    };
}

function formatTimestamp(value) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "numeric",
        minute: "2-digit",
    }).format(date);
}

export default function EditContactsClient() {
    const router = useRouter();
    const { userId, loading: userLoading } = useCurrentUserId();

    const [requests, setRequests] = useState([]);
    const [originalById, setOriginalById] = useState({});
    const [loading, setLoading] = useState(true);
    const [authorized, setAuthorized] = useState(false);
    const [error, setError] = useState("");
    const [savingId, setSavingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    // Check user admin status and load contact requests on page load
    useEffect(() => {
        let active = true;

        async function loadPage() {
            if (userLoading) {
                return;
            }

            const sessionUserId = await getSessionUserId();

            const effectiveUserId = userId || sessionUserId || null;

            if (!effectiveUserId) {
                router.replace("/login");
                return;
            }

            const { data: userRow, error: userError } = await selectRows("users", {
                columns: "id,is_admin",
                where: [{ column: "id", op: "eq", value: effectiveUserId }],
                single: "maybe",
            });

            if (!active) {
                return;
            }

            if (userError || !userRow || !userRow.is_admin) {
                router.replace("/");
                return;
            }

            setAuthorized(true);

            const { data, error: requestsError } = await selectRows("contact_reqs", {
                columns: "id,created_at,name,email,phone,message,open",
                orderBy: [
                    { column: "open", ascending: false },
                    { column: "created_at", ascending: false },
                ],
            });

            if (!active) {
                return;
            }

            if (requestsError) {
                setError(requestsError.message || "Unable to load contact requests.");
            } else {
                const loaded = data || [];
                setRequests(loaded);
                setOriginalById(Object.fromEntries(loaded.map((item) => [item.id, normalizeRequest(item)])));
            }

            setLoading(false);
        }

        loadPage();

        return () => {
            active = false;
        };
    }, [router, userId, userLoading]);

    function updateField(id, field, value) {
        setRequests((prev) =>
            prev.map((item) => {
                if (item.id !== id) {
                    return item;
                }

                return { ...item, [field]: value };
            })
        );
    }

    // Mark rows dirty if there are unsaved changes different from original
    function isRowDirty(item) {
        const original = originalById[item.id];
        if (!original) {
            return false;
        }

        const current = normalizeRequest(item);
        return EDITABLE_FIELDS.some((field) => current[field] !== original[field]);
    }

    const hasUnsavedChanges = requests.some((item) => isRowDirty(item));

    // Register this component's unsaved state with global handler to avoid duplicates
    const _unsavedId = useRef(null);
    if (_unsavedId.current === null) _unsavedId.current = String(Math.random());

    useEffect(() => {
        setComponentUnsaved(_unsavedId.current, hasUnsavedChanges);
        return () => setComponentUnsaved(_unsavedId.current, false);
    }, [hasUnsavedChanges]);

    // db/form helpers
    async function saveRequest(item) {
        setSavingId(item.id);
        setError("");

        const payload = {
            name: toNullableText(item.name),
            email: toNullableText(item.email),
            phone: toNullableText(item.phone),
            message: toNullableText(item.message),
            open: Boolean(item.open),
        };

        const { error: updateError } = await updateRows("contact_reqs", payload, {
            where: [{ column: "id", op: "eq", value: item.id }],
        });

        if (updateError) {
            setError(updateError.message || "Unable to save contact request.");
        } else {
            setOriginalById((prev) => ({
                ...prev,
                [item.id]: normalizeRequest(item),
            }));
        }

        setSavingId(null);
    }

    async function deleteRequest(item) {
        if (!item?.id || deletingId) {
            return;
        }

        const shouldDelete = window.confirm("Delete this row?");
        if (!shouldDelete) {
            return;
        }

        setDeletingId(item.id);
        setError("");

        const { error: deleteError } = await deleteRows("contact_reqs", {
            where: [{ column: "id", op: "eq", value: item.id }],
        });

        if (deleteError) {
            setError(deleteError.message || "Unable to delete contact request.");
            setDeletingId(null);
            return;
        }

        setRequests((prev) => prev.filter((request) => request.id !== item.id));
        setOriginalById((prev) => {
            const next = { ...prev };
            delete next[item.id];
            return next;
        });
        setDeletingId(null);
    }

    if (userLoading || loading) {
        return (
            <div className="container mx-auto px-4 py-10 text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400">Loading contact requests...</p>
            </div>
        );
    }

    if (!authorized) {
        return (
            <div className="container mx-auto px-4 py-10 text-center">
                <p>You do not have permission to view this page.</p>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 pb-4">
            {error ? (
                <p className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>
            ) : null}

            <div className="overflow-x-auto">
                <table className="table-edit">
                    <thead>
                        <tr className="bg-gray-100 dark:bg-gray-800">
                            <th className="text-edit-table">Submitted</th>
                            <th className="text-edit-table">Name</th>
                            <th className="text-edit-table">Email</th>
                            <th className="text-edit-table">Phone</th>
                            <th className="text-edit-table">Message</th>
                            <th className="text-edit-table w-10">Open</th>
                            <th className="text-edit-table w-10">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {requests.map((item) => {
                            const rowDirty = isRowDirty(item);

                            return (
                                <tr key={item.id} className={item.open ? "" : "bg-gray-100 dark:bg-gray-800"}>
                                    <td className="text-edit-table">{formatTimestamp(item.created_at)}</td>
                                    <td className="text-edit-table">
                                        <input
                                            type="text"
                                            value={item.name || ""}
                                            onChange={(event) => updateField(item.id, "name", event.target.value)}
                                            className="w-40 input-table"
                                        />
                                    </td>
                                    <td className="text-edit-table">
                                        <input
                                            type="email"
                                            value={item.email || ""}
                                            onChange={(event) => updateField(item.id, "email", event.target.value)}
                                            className="w-52 input-table"
                                        />
                                    </td>
                                    <td className="text-edit-table">
                                        <input
                                            type="text"
                                            value={item.phone || ""}
                                            onChange={(event) => updateField(item.id, "phone", event.target.value)}
                                            className="w-36 input-table"
                                        />
                                    </td>
                                    <td className="text-edit-table w-80">
                                        <textarea
                                            value={item.message || ""}
                                            onChange={(event) => updateField(item.id, "message", event.target.value)}
                                            rows={3}
                                            className="input-table w-full"
                                        />
                                    </td>
                                    <td className="text-edit-table text-center">
                                        <input
                                            type="checkbox"
                                            checked={Boolean(item.open)}
                                            onChange={(event) => updateField(item.id, "open", event.target.checked)}
                                        />
                                    </td>
                                    <td className="text-edit-table">
                                        <div className="flex flex-col gap-2">
                                            <button
                                                type="button"
                                                onClick={() => saveRequest(item)}
                                                aria-label={savingId === item.id ? "Saving..." : "Save"}
                                                disabled={savingId === item.id || !rowDirty || deletingId === item.id}
                                                className="btn-save"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0 0 21 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 0 0-1.913-.247M6.34 18H5.25A2.25 2.25 0 0 1 3 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 0 1 1.913-.247m10.5 0a48.536 48.536 0 0 0-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5Zm-3 0h.008v.008H15V10.5Z" />
                                                </svg>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => deleteRequest(item)}
                                                disabled={deletingId === item.id || savingId === item.id}
                                                className="btn-delete"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                </svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
