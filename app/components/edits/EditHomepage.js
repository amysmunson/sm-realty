// Allows admin to replace the homepage image by uploading a new one, 
// with automatic cleanup of old homepage photos and handling of any photos linked to properties 

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { selectRows, insertRows, updateRows, deleteRows } from "@/lib/db";
import { getPublicUrl, uploadFile, removeFiles } from "@/lib/storage";
import { getSessionUserId } from "@/lib/auth";
import { useCurrentUserId } from "@/lib/useCurrentUserId";

function getPhotoPublicUrl(fileName) {
	return getPublicUrl(fileName);
}

// Build a safe storage file name for the uploaded homepage photo, using a timestamp and sanitized version of the original file name
function buildHomepageStorageFileName(originalName) {
	const extensionMatch = originalName.match(/\.[a-zA-Z0-9]+$/);
	const extension = extensionMatch ? extensionMatch[0].toLowerCase() : "";
	const baseName = originalName
		.replace(/\.[^/.]+$/, "")
		.toLowerCase()
		.replace(/[^a-z0-9-_]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 64);

	const safeBaseName = baseName || "homepage";
	return `homepage/${Date.now()}-${safeBaseName}${extension}`;
}

async function cleanupHomepageDuplicates(photos, keepPhotoId) {
	const duplicates = (photos || []).filter((photo) => photo.id !== keepPhotoId);

	for (const photo of duplicates) {
		// For photos linked to properties, we keep the row but set homepage to false
		if (photo.p_id) {
			await updateRows("photos", { homepage: false }, {
				where: [{ column: "id", op: "eq", value: photo.id }],
			});
			continue;
		}

		// For unlinked photos, we delete the row and the file from storage
		await deleteRows("photos", { where: [{ column: "id", op: "eq", value: photo.id }] });

		if (photo.file_name) {
			await removeFiles([photo.file_name]);
		}
	}
}

export default function EditHomepage() {
	const router = useRouter();
	const { userId, loading: userLoading } = useCurrentUserId();

	const [homepagePhotos, setHomepagePhotos] = useState([]);
	const [loading, setLoading] = useState(true);
	const [authorized, setAuthorized] = useState(false);
	const [working, setWorking] = useState(false);
	const [error, setError] = useState("");
	const uploadInputRef = useRef(null);

	// Load from the db
	async function loadHomepagePhotos() {
		const { data, error: photosError } = await selectRows("photos", {
			columns: "id,file_name,p_id,homepage,created_at",
			where: [{ column: "homepage", op: "eq", value: true }],
			orderBy: [{ column: "created_at", ascending: true }],
		});

		if (photosError) {
			setError(photosError.message || "Unable to load homepage photos.");
			return;
		}

		setHomepagePhotos(
			(data || []).map((photo) => ({
				...photo,
				publicUrl: getPhotoPublicUrl(photo.file_name),
			}))
		);
	}

	// Check authorization and load homepage photos on mount, redirecting if not authorized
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
			await loadHomepagePhotos();

			if (!active) {
				return;
			}

			setLoading(false);
		}

		loadPage();

		return () => {
			active = false;
		};
	}, [router, userId, userLoading]);

	// Handle file input change to upload a new homepage photo
	async function handleUploadFile(event) {
		const file = event.target.files?.[0];
		if (!file || working) {
			return;
		}

		setWorking(true);
		setError("");

		const storageFileName = buildHomepageStorageFileName(file.name);
		const { error: uploadError } = await uploadFile(storageFileName, file);

		if (uploadError) {
			setError(uploadError.message || "Unable to upload homepage photo.");
			setWorking(false);
			return;
		}

		const { data: insertedPhoto, error: insertError } = await insertRows(
			"photos",
			{
				file_name: storageFileName,
				p_id: null,
				order: 1,
				homepage: true,
			},
			{ columns: "id,file_name,p_id,homepage,created_at", single: "one" }
		);

		if (insertError || !insertedPhoto) {
			await removeFiles([storageFileName]);
			setError(insertError?.message || "Unable to save homepage photo.");
			setWorking(false);
			return;
		}

		const { data: allHomepageData, error: allHomepageError } = await selectRows("photos", {
			columns: "id,file_name,p_id,homepage,created_at",
			where: [{ column: "homepage", op: "eq", value: true }],
			orderBy: [{ column: "created_at", ascending: true }],
		});

		if (allHomepageError) {
			setError(allHomepageError.message || "Unable to validate homepage photos.");
			setWorking(false);
			return;
		}

		await cleanupHomepageDuplicates(allHomepageData || [], insertedPhoto.id);
		await loadHomepagePhotos();

		if (uploadInputRef.current) {
			uploadInputRef.current.value = "";
		}

		setWorking(false);
	}

	if (userLoading || loading) {
		return (
			<div className="container mx-auto px-4 py-10 text-center">
				<p className="text-sm text-gray-600 dark:text-gray-400">Loading homepage photos...</p>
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

			<div className="mb-4 flex items-stretch gap-4">
				<div className="flex flex-none items-stretch self-stretch">
					<label
						htmlFor="homepage-upload-input"
						className={`btn-secondary-blue inline-flex h-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 ${
							working ? "cursor-not-allowed opacity-50" : ""
						}`}
						aria-label={working ? "Uploading..." : "Upload Homepage Photo"}
					>
						<div className="flex items-center gap-2">
						<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
							<path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
						</svg>
						<span>Upload</span>
						</div>
					</label>
					<input
						id="homepage-upload-input"
						ref={uploadInputRef}
						type="file"
						accept="image/*"
						onChange={handleUploadFile}
						disabled={working}
						className="hidden"
					/>
				</div>

				<div className="banner-info">
					Multiple homepage entries may exist historically, but only the first is used. Uploading a new homepage photo
					will replace the existing. Unlinked homepage rows are deleted, and property-linked rows are kept
					with homepage turned off.
				</div>
			</div>

			<div className="overflow-x-auto">
				<table className="table-edit">
					<thead>
						<tr className="bg-gray-100 dark:bg-gray-800">
							<th className="text-edit-table">Preview</th>
							<th className="text-edit-table">Source</th>
							<th className="text-edit-table">File</th>
						</tr>
					</thead>
					<tbody>
						{homepagePhotos.length === 0 ? (
							<tr>
								<td colSpan={4} className="border border-gray-300 dark:border-gray-700 p-3 text-center text-gray-600 dark:text-gray-400">
									No homepage photos found.
								</td>
							</tr>
						) : (
							homepagePhotos.map((photo, index) => (
								<tr key={photo.id} className={index === 0 ? "" : "bg-gray-100 dark:bg-gray-800"}>
									<td className="text-edit-table">
										{photo.publicUrl ? (
											<img
												src={photo.publicUrl}
												alt={`Homepage photo ${index + 1}`}
												className="h-24 w-32 rounded object-cover"
											/>
										) : (
											<div className="flex h-24 w-32 items-center justify-center rounded bg-gray-200 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-400">
												No preview
											</div>
										)}
									</td>
									<td className="text-edit-table">
										{photo.p_id ? `Property ${photo.p_id}` : "Homepage Upload"}
									</td>
									<td className="text-edit-table text-xs text-gray-600 dark:text-gray-400">{photo.file_name || "-"}</td>
								</tr>
							))
						)}
					</tbody>
				</table>
			</div>
		</div>
	);
}
