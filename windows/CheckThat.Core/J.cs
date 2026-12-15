using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace CheckThat.Core;

/// <summary>Reading JSON records the way logic.js reads JavaScript objects.</summary>
public static class J
{
    public static string? Str(JsonNode? node) =>
        node is JsonValue v && v.GetValueKind() == JsonValueKind.String ? v.GetValue<string>() : null;

    /// <summary>JavaScript's String(x || ""): text, or "" for nothing.</summary>
    public static string Text(JsonNode? node) => node switch
    {
        null => "",
        JsonValue v when v.GetValueKind() == JsonValueKind.String => v.GetValue<string>(),
        JsonValue v when v.GetValueKind() == JsonValueKind.Number => Num(v) is var n && n == 0 ? "" : n.ToString(CultureInfo.InvariantCulture),
        JsonValue v when v.GetValueKind() == JsonValueKind.False => "",
        _ => node.ToJsonString()
    };

    /// <summary>JavaScript truthiness.</summary>
    public static bool Truthy(JsonNode? node) => node switch
    {
        null => false,
        JsonValue v => v.GetValueKind() switch
        {
            JsonValueKind.String => v.GetValue<string>().Length > 0,
            JsonValueKind.True => true,
            JsonValueKind.Number => Num(v) is var n && n != 0 && !double.IsNaN(n),
            _ => false
        },
        _ => true
    };

    public static double Num(JsonNode? node)
    {
        if (node is not JsonValue v || v.GetValueKind() != JsonValueKind.Number)
            return double.NaN;
        if (v.TryGetValue(out double d))
            return d;
        if (v.TryGetValue(out int i))
            return i;
        if (v.TryGetValue(out long l))
            return l;
        return double.Parse(v.ToJsonString(), CultureInfo.InvariantCulture);
    }

    public static long Long(JsonNode? node) => Num(node) is var n && !double.IsNaN(n) ? (long)n : 0;

    /// <summary>JavaScript's ===, for the values JSON holds.</summary>
    public static bool Same(JsonNode? a, JsonNode? b)
    {
        if (a is null || b is null)
            return a is null && b is null;
        if (a is not JsonValue va || b is not JsonValue vb)
            return ReferenceEquals(a, b);
        var ka = va.GetValueKind();
        var kb = vb.GetValueKind();
        if (ka == JsonValueKind.Number && kb == JsonValueKind.Number)
            return Num(va) == Num(vb);
        if (ka == JsonValueKind.String && kb == JsonValueKind.String)
            return va.GetValue<string>() == vb.GetValue<string>();
        return ka == kb && (ka is JsonValueKind.True or JsonValueKind.False or JsonValueKind.Null);
    }

    public static List<JsonObject> Objects(JsonNode? node) =>
        (node as JsonArray)?.OfType<JsonObject>().ToList() ?? [];

    public static Dictionary<string, JsonObject> Map(JsonNode? node)
    {
        var map = new Dictionary<string, JsonObject>();
        if (node is JsonObject o)
            foreach (var (key, value) in o)
                if (value is JsonObject record)
                    map[key] = (JsonObject)record.DeepClone();
        return map;
    }

    public static JsonObject FromMap(Dictionary<string, JsonObject> map)
    {
        var o = new JsonObject();
        foreach (var (key, value) in map)
            o[key] = value.DeepClone();
        return o;
    }

    public static JsonArray Array(IEnumerable<JsonObject> records) =>
        new(records.Select(r => (JsonNode)r.DeepClone()).ToArray());

    /// <summary>A copy, with the server's own counter (rev): the local copy keeps it, so a
    /// refused change of a record the server has isn't thrown away.</summary>
    public static JsonObject CopyOf(JsonObject record) => (JsonObject)record.DeepClone();

    /// <summary>A copy without the server's own counter (rev), for the upload.</summary>
    public static JsonObject WithoutRev(JsonObject record)
    {
        var copy = CopyOf(record);
        copy.Remove("rev");
        return copy;
    }

    /// <summary>A stable text of a JSON value (keys sorted, numbers as numbers) to compare two values.</summary>
    public static string Canonical(JsonNode? node)
    {
        var text = new StringBuilder();
        Write(node, text);
        return text.ToString();
    }

    static void Write(JsonNode? node, StringBuilder text)
    {
        switch (node)
        {
            case null:
                text.Append("null");
                break;
            case JsonObject o:
                text.Append('{');
                var first = true;
                foreach (var (key, value) in o.OrderBy(p => p.Key, StringComparer.Ordinal))
                {
                    if (!first)
                        text.Append(',');
                    first = false;
                    text.Append(JsonSerializer.Serialize(key)).Append(':');
                    Write(value, text);
                }
                text.Append('}');
                break;
            case JsonArray a:
                text.Append('[');
                for (var i = 0; i < a.Count; i++)
                {
                    if (i > 0)
                        text.Append(',');
                    Write(a[i], text);
                }
                text.Append(']');
                break;
            case JsonValue v when v.GetValueKind() == JsonValueKind.Number:
                var n = Num(v);
                text.Append(double.IsFinite(n) ? n.ToString("R", CultureInfo.InvariantCulture) : "null");
                break;
            default:
                text.Append(node.ToJsonString());
                break;
        }
    }
}
