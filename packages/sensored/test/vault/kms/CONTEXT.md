# KMS provider tests

The base provider and the Azure, GCP, HashiCorp, and WorkOS providers use
in-process mocks. Each test gets a fresh client mock so error cases can run in
any order. AWS tests use a local fakecloud instance on port 4533 when
`KMS_INTEGRATION=1`. The AWS compatibility fixture pins the encrypted map
from the version 1 enterprise format and wraps its test data key with
fakecloud for each run.
