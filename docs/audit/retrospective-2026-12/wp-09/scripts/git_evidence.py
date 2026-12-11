#!/usr/bin/env python3
"""Git/blob helpers for WP-09."""
from __future__ import annotations

import hashlib
import subprocess

from wp09_config import REPO_ROOT


def normalise_crlf(data: bytes) -> bytes:
	return data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")


def git_blob_raw(commit: str, path: str) -> bytes:
	return subprocess.check_output(
		["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"],
		stderr=subprocess.DEVNULL,
	)


def blob_exists(commit: str, path: str) -> bool:
	try:
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "cat-file", "-e", f"{commit}:{path}"],
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def lf_sha256_path(path: str) -> str:
	return hashlib.sha256(normalise_crlf(open(path, "rb").read())).hexdigest()