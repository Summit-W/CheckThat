import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ksp)
    alias(libs.plugins.roborazzi)
}

// The version lives in version.properties (the release workflow checks it against the tag; F-Droid reads it)
val versionFile = Properties().apply { rootProject.file("version.properties").inputStream().use { load(it) } }

// Signing: the release workflow decodes the keystore from GitHub Secrets and passes its path here.
// Without it the release APK stays unsigned (as F-Droid builds it before comparing it with ours).
val keystorePath: String? = System.getenv("CHECKTHAT_KEYSTORE")
val keystorePassword: String? = System.getenv("CHECKTHAT_KEYSTORE_PASSWORD")

android {
    namespace = "cz.checkthat"
    // Compose 2026.12 needs Android API 37.1 or later (a minor API level)
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }
    buildToolsVersion = "37.0.0"

    defaultConfig {
        applicationId = "cz.checkthat"
        minSdk = 31
        targetSdk = 35
        versionName = versionFile.getProperty("versionName")
        versionCode = versionFile.getProperty("versionCode").toInt()
    }

    signingConfigs {
        if (keystorePath != null && keystorePassword != null) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = keystorePassword
                keyAlias = "checkthat"
                keyPassword = keystorePassword
            }
        }
    }

    buildTypes {
        // (beside the released app on the same phone)
        debug { applicationIdSuffix = ".debug" }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release")
            // Reproducible: the same APK from the same sources anywhere (F-Droid checks ours against its own build)
            vcsInfo.include = false
        }
    }

    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    testOptions {
        unitTests.isIncludeAndroidResources = true
        unitTests.all { test ->
            test.systemProperty("robolectric.graphicsMode", "NATIVE")
            // Sample data is in Prague time; new items take the device's zone
            test.systemProperty("user.timezone", "Europe/Prague")
            // Logic tests check the Czech texts unless a test pins English (Tx.forced)
            test.systemProperty("user.language", "cs")
            test.systemProperty("user.country", "CZ")
            test.environment("CHECKTHAT_SERVER_BIN", System.getenv("CHECKTHAT_SERVER_BIN") ?: "")
            test.environment("CI", System.getenv("CI") ?: "")
            // The answers logic.js gives, which the Kotlin rules must give too (SharedCasesTest)
            test.systemProperty("checkthat.sharedCases", rootProject.file("../shared/logic-cases.json").absolutePath)
            // The made-up data of the pictures in the README (ShowcaseTest)
            test.systemProperty("checkthat.showcase", rootProject.file("../shared/showcase.json").absolutePath)
            // Where Maven Central can't be reached, a folder with the android-all jars Robolectric needs
            val depsDir = System.getenv("ROBOLECTRIC_DEPS_DIR")
            if (depsDir != null) {
                test.systemProperty("robolectric.offline", "true")
                test.systemProperty("robolectric.dependency.dir", depsDir)
            } else {
                // repo1.maven.org often answers 429 to CI runners; Google's copy of Maven Central doesn't
                test.systemProperty("robolectric.dependency.repo.url", "https://maven-central.storage-download.googleapis.com/maven2")
            }
        }
    }
    packaging {
        resources.excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }
}

kotlin {
    compilerOptions.jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
}

ksp {
    arg("room.schemaLocation", "$projectDir/schemas")
}

dependencies {
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.material3)
    implementation(libs.compose.ui)
    implementation(libs.compose.ui.tooling.preview)
    implementation(libs.activity.compose)
    implementation(libs.core.ktx)
    implementation(libs.lifecycle.runtime)
    implementation(libs.room.runtime)
    implementation(libs.room.ktx)
    ksp(libs.room.compiler)
    implementation(libs.work)
    implementation(libs.glance)
    implementation(libs.glance.material3)
    implementation(libs.serialization.json)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test.junit4)
    debugImplementation(libs.compose.ui.test.manifest)
}
