#!/bin/sh
cd "$(dirname "$0")" || exit 1
node online/local.mjs --lan
