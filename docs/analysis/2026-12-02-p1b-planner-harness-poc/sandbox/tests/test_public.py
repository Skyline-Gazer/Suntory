"""Visible public tests for the P1B handoff sandbox fixture."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from identity import make_urn, parse_urn, resolve_identity, register  # noqa: E402


class TestPublic(unittest.TestCase):
    def test_urn_basic(self):
        self.assertEqual(make_urn("p-42", "en"), "urn:post:p-42:en")

    def test_urn_default_locale_no_special_case(self):
        self.assertEqual(make_urn("p-42", "en-us"), "urn:post:p-42:en-us")

    def test_urn_encoding(self):
        self.assertEqual(make_urn("a b", "en"), "urn:post:a%20b:en")
        self.assertEqual(make_urn("café", "fr"), "urn:post:caf%C3%A9:fr")

    def test_roundtrip(self):
        declared, locale = parse_urn(make_urn("标题/1", "zh-hans"))
        self.assertEqual(declared, "标题/1")
        self.assertEqual(locale, "zh-hans")

    def test_parse_rejects_malformed(self):
        for bad in ["http:x:y", "urn:post:onlytwo", "urn:post:a:b:c", "", "urn:post::en"]:
            with self.assertRaises(ValueError):
                parse_urn(bad)

    def test_resolve_migration(self):
        out = resolve_identity("", "en", "https://x.test/en/posts/9")
        self.assertEqual(out["identity"], "url:https://x.test/en/posts/9")
        self.assertTrue(out["needs_migration"])

    def test_resolve_direct(self):
        out = resolve_identity("p-7", "pt-br", None)
        self.assertEqual(out["identity"], "urn:post:p-7:pt-br")
        self.assertFalse(out["needs_migration"])

    def test_register_collision_and_duplicate(self):
        with self.assertRaises(ValueError):
            register([
                {"declared_id": "a b", "locale": "en"},
                {"declared_id": "a%20b", "locale": "en"},
            ])
        with self.assertRaises(ValueError):
            register([
                {"declared_id": "a b", "locale": "en"},
                {"declared_id": "a b", "locale": "en"},
            ])


if __name__ == "__main__":
    unittest.main()
