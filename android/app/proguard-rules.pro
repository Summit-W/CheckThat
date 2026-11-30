# kotlinx.serialization keeps what it needs through its own consumer rules.
# Glance action callbacks are created by class name.
-keep class * implements androidx.glance.appwidget.action.ActionCallback { <init>(); }
