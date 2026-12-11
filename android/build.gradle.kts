// R8 newer than the one AGP brings: R8 9.5.29 (AGP 9.5.3) writes the mapping in a random order
// in places, so the map id inside classes.dex changes from build to build (not reproducible)
buildscript {
    repositories { google() }
    dependencies { classpath("com.android.tools:r8:9.6.1") }
}

plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.ksp) apply false
    alias(libs.plugins.roborazzi) apply false
}
