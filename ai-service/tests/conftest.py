import pytest
from helpers import NOW

from app import features, synthetic


@pytest.fixture(scope="session")
def hourly():
    return synthetic.generate(bins=8, days=25, end=NOW)


@pytest.fixture(scope="session")
def feats(hourly):
    return features.build(hourly)
