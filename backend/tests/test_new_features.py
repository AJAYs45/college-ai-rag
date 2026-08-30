from app.models.grievance import ROUTING_MAP, GrievanceCategory
from app.services.analytics_service import _bucket_topic
from app.rag.generation import _extract_json, GenerationError
import pytest


def test_every_grievance_category_has_a_route():
    for category in GrievanceCategory:
        assert category.value in ROUTING_MAP
        assert ROUTING_MAP[category.value]  # non-empty


def test_hostel_routes_to_warden():
    assert ROUTING_MAP[GrievanceCategory.HOSTEL.value] == "Warden"


def test_academic_routes_to_hod():
    assert ROUTING_MAP[GrievanceCategory.ACADEMIC.value] == "HOD"


def test_topic_bucketing_matches_keywords():
    assert _bucket_topic("Which companies are hiring for placement?") == "Placement"
    assert _bucket_topic("What is the exam syllabus for unit 3?") == "Exam"
    assert _bucket_topic("Hostel mess timing please") == "Hostel"
    assert _bucket_topic("asdkjhasdkjh random gibberish") == "Other"


def test_extract_json_handles_plain_json():
    assert _extract_json('{"a": 1}') == {"a": 1}


def test_extract_json_handles_fenced_json():
    raw = '```json\n{"a": 1}\n```'
    assert _extract_json(raw) == {"a": 1}


def test_extract_json_raises_on_garbage():
    with pytest.raises(GenerationError):
        _extract_json("this is not json at all")
