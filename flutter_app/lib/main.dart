import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  runApp(const Snap2PriceApp());
}

class Snap2PriceApp extends StatelessWidget {
  const Snap2PriceApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Snap2Price',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0F766E),
          brightness: Brightness.light,
        ),
        useMaterial3: true,
      ),
      home: const HomePage(),
    );
  }
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  static const String _settingsPrefix = 'runtime_settings.';
  static const String _defaultLlmBaseUrl = 'http://localhost:11434/v1';

  final ApiClient _api = ApiClient();
  final ImagePicker _imagePicker = ImagePicker();
  final TextEditingController _filterController = TextEditingController(
    text: '5000元以内黑色Apple',
  );

  final TextEditingController _visionBaseUrlController = TextEditingController(
    text: _defaultLlmBaseUrl,
  );
  final TextEditingController _visionModelController = TextEditingController();
  final TextEditingController _visionApiKeyController = TextEditingController();
  final TextEditingController _textBaseUrlController = TextEditingController(
    text: _defaultLlmBaseUrl,
  );
  final TextEditingController _textModelController = TextEditingController();
  final TextEditingController _textApiKeyController = TextEditingController();
  final TextEditingController _apiBaseUrlController = TextEditingController(
    text: ApiClient.defaultBaseUrl,
  );

  bool _loading = false;
  String _dataSource = 'mock';
  String _visionMode = 'mock';
  String _textMode = 'mock';
  String _visionApiFormat = 'volcengine-ark';
  String _textApiFormat = 'volcengine-ark';
  bool _hasSearched = false;
  String? _selectedImageBase64;
  String? _selectedImageName;
  Uint8List? _selectedImageBytes;
  String? _error;
  RecognitionData? _recognition;
  ProductStats? _stats;
  SearchMeta? _searchMeta;
  List<Product> _products = const [];
  List<Product> _suggestionBaseProducts = const [];
  List<Product> _naturalFilterProducts = const [];
  List<SuggestionCardData> _suggestions = const [];
  String? _activeSuggestionId;
  Map<String, dynamic>? _naturalFilterConditions;
  Map<String, dynamic>? _activeSuggestionConditions;
  Map<String, dynamic>? _conditions;

  @override
  void initState() {
    super.initState();
    _loadRuntimeSettings();
  }

  @override
  void dispose() {
    _filterController.dispose();
    _visionBaseUrlController.dispose();
    _visionModelController.dispose();
    _visionApiKeyController.dispose();
    _textBaseUrlController.dispose();
    _textModelController.dispose();
    _textApiKeyController.dispose();
    _apiBaseUrlController.dispose();
    super.dispose();
  }

  Future<void> _loadRuntimeSettings() async {
    final prefs = await SharedPreferences.getInstance();
    if (!mounted) return;

    final apiBaseUrl = ApiClient.normalizeBaseUrl(
      prefs.getString('${_settingsPrefix}apiBaseUrl') ??
          ApiClient.defaultBaseUrl,
    );

    setState(() {
      _apiBaseUrlController.text = apiBaseUrl;
      _api.baseUrl = apiBaseUrl;
      _dataSource = prefs.getString('${_settingsPrefix}dataSource') ?? 'mock';
      _visionMode = prefs.getString('${_settingsPrefix}visionMode') ?? 'mock';
      _textMode = prefs.getString('${_settingsPrefix}textMode') ?? 'mock';
      _visionApiFormat = _normalizeApiFormat(
        prefs.getString('${_settingsPrefix}visionApiFormat'),
      );
      _textApiFormat = _normalizeApiFormat(
        prefs.getString('${_settingsPrefix}textApiFormat'),
      );
      _visionBaseUrlController.text =
          prefs.getString('${_settingsPrefix}visionBaseUrl') ??
          _defaultLlmBaseUrl;
      _visionModelController.text =
          prefs.getString('${_settingsPrefix}visionModel') ?? '';
      _visionApiKeyController.text =
          prefs.getString('${_settingsPrefix}visionApiKey') ?? '';
      _textBaseUrlController.text =
          prefs.getString('${_settingsPrefix}textBaseUrl') ??
          _defaultLlmBaseUrl;
      _textModelController.text =
          prefs.getString('${_settingsPrefix}textModel') ?? '';
      _textApiKeyController.text =
          prefs.getString('${_settingsPrefix}textApiKey') ?? '';
    });
  }

  Future<void> _saveRuntimeSettings() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      '${_settingsPrefix}apiBaseUrl',
      _apiBaseUrlController.text.trim(),
    );
    await prefs.setString('${_settingsPrefix}dataSource', _dataSource);
    await prefs.setString('${_settingsPrefix}visionMode', _visionMode);
    await prefs.setString('${_settingsPrefix}textMode', _textMode);
    await prefs.setString(
      '${_settingsPrefix}visionApiFormat',
      _visionApiFormat,
    );
    await prefs.setString('${_settingsPrefix}textApiFormat', _textApiFormat);
    await prefs.setString(
      '${_settingsPrefix}visionBaseUrl',
      _visionBaseUrlController.text.trim(),
    );
    await prefs.setString(
      '${_settingsPrefix}visionModel',
      _visionModelController.text.trim(),
    );
    await prefs.setString(
      '${_settingsPrefix}visionApiKey',
      _visionApiKeyController.text.trim(),
    );
    await prefs.setString(
      '${_settingsPrefix}textBaseUrl',
      _textBaseUrlController.text.trim(),
    );
    await prefs.setString(
      '${_settingsPrefix}textModel',
      _textModelController.text.trim(),
    );
    await prefs.setString(
      '${_settingsPrefix}textApiKey',
      _textApiKeyController.text.trim(),
    );
  }

  Future<void> _openRuntimeSettings() async {
    final apiBaseUrlController = TextEditingController(
      text: _apiBaseUrlController.text,
    );
    final visionBaseUrlController = TextEditingController(
      text: _visionBaseUrlController.text,
    );
    final visionModelController = TextEditingController(
      text: _visionModelController.text,
    );
    final visionApiKeyController = TextEditingController(
      text: _visionApiKeyController.text,
    );
    final textBaseUrlController = TextEditingController(
      text: _textBaseUrlController.text,
    );
    final textModelController = TextEditingController(
      text: _textModelController.text,
    );
    final textApiKeyController = TextEditingController(
      text: _textApiKeyController.text,
    );
    var dataSource = _dataSource;
    var visionMode = _visionMode;
    var textMode = _textMode;
    var visionApiFormat = _visionApiFormat;
    var textApiFormat = _textApiFormat;

    final result = await showDialog<RuntimeConfigData>(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              title: const Text('Runtime settings'),
              content: SizedBox(
                width: 520,
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      TextField(
                        controller: apiBaseUrlController,
                        keyboardType: TextInputType.url,
                        decoration: const InputDecoration(
                          labelText: 'Backend API base URL',
                          hintText: 'http://192.168.1.23:3000/api/v1',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        initialValue: dataSource,
                        decoration: const InputDecoration(
                          labelText: 'Product data source',
                          border: OutlineInputBorder(),
                        ),
                        items: const [
                          DropdownMenuItem(value: 'mock', child: Text('Mock')),
                          DropdownMenuItem(
                            value: 'postgres',
                            child: Text('PostgreSQL'),
                          ),
                        ],
                        onChanged: (value) {
                          if (value == null) return;
                          setDialogState(() {
                            dataSource = value;
                          });
                        },
                      ),
                      const SizedBox(height: 12),
                      _AiModeFields(
                        title: 'Vision processing',
                        mode: visionMode,
                        apiFormat: visionApiFormat,
                        baseUrlController: visionBaseUrlController,
                        modelController: visionModelController,
                        apiKeyController: visionApiKeyController,
                        onModeChanged: (value) {
                          setDialogState(() {
                            visionMode = value;
                          });
                        },
                        onApiFormatChanged: (value) {
                          setDialogState(() {
                            visionApiFormat = value;
                          });
                        },
                      ),
                      const SizedBox(height: 12),
                      _AiModeFields(
                        title: 'Suggestions and filters',
                        mode: textMode,
                        apiFormat: textApiFormat,
                        baseUrlController: textBaseUrlController,
                        modelController: textModelController,
                        apiKeyController: textApiKeyController,
                        onModeChanged: (value) {
                          setDialogState(() {
                            textMode = value;
                          });
                        },
                        onApiFormatChanged: (value) {
                          setDialogState(() {
                            textApiFormat = value;
                          });
                        },
                      ),
                    ],
                  ),
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Cancel'),
                ),
                FilledButton(
                  onPressed: () {
                    Navigator.of(context).pop(
                      RuntimeConfigData(
                        apiBaseUrl: ApiClient.normalizeBaseUrl(
                          apiBaseUrlController.text,
                        ),
                        dataSource: dataSource,
                        vision: AiRuntimeData(
                          mode: visionMode,
                          apiFormat: visionApiFormat,
                          baseUrl: visionBaseUrlController.text.trim(),
                          apiKey: visionApiKeyController.text.trim(),
                          model: visionModelController.text.trim(),
                        ),
                        text: AiRuntimeData(
                          mode: textMode,
                          apiFormat: textApiFormat,
                          baseUrl: textBaseUrlController.text.trim(),
                          apiKey: textApiKeyController.text.trim(),
                          model: textModelController.text.trim(),
                        ),
                      ),
                    );
                  },
                  child: const Text('Apply'),
                ),
              ],
            );
          },
        );
      },
    );

    Future<void>.delayed(const Duration(milliseconds: 300), () {
      apiBaseUrlController.dispose();
      visionBaseUrlController.dispose();
      visionModelController.dispose();
      visionApiKeyController.dispose();
      textBaseUrlController.dispose();
      textModelController.dispose();
      textApiKeyController.dispose();
    });

    if (result == null || !mounted) return;

    setState(() {
      _apiBaseUrlController.text = result.apiBaseUrl;
      _api.baseUrl = result.apiBaseUrl;
      _dataSource = result.dataSource;
      _visionMode = result.vision.mode;
      _textMode = result.text.mode;
      _visionApiFormat = result.vision.apiFormat;
      _textApiFormat = result.text.apiFormat;
      _visionBaseUrlController.text = result.vision.baseUrl;
      _visionModelController.text = result.vision.model;
      _visionApiKeyController.text = result.vision.apiKey;
      _textBaseUrlController.text = result.text.baseUrl;
      _textModelController.text = result.text.model;
      _textApiKeyController.text = result.text.apiKey;
    });
    await _saveRuntimeSettings();
  }

  RuntimeConfigData _runtimeConfig() {
    return RuntimeConfigData(
      apiBaseUrl: _apiBaseUrlController.text.trim(),
      dataSource: _dataSource,
      vision: AiRuntimeData(
        mode: _normalizeMode(_visionMode),
        apiFormat: _normalizeApiFormat(_visionApiFormat),
        baseUrl: _visionBaseUrlController.text.trim(),
        apiKey: _visionApiKeyController.text.trim(),
        model: _visionModelController.text.trim(),
      ),
      text: AiRuntimeData(
        mode: _normalizeMode(_textMode),
        apiFormat: _normalizeApiFormat(_textApiFormat),
        baseUrl: _textBaseUrlController.text.trim(),
        apiKey: _textApiKeyController.text.trim(),
        model: _textModelController.text.trim(),
      ),
    );
  }

  String _normalizeMode(String? value) {
    return value == 'llm' ? 'llm' : 'mock';
  }

  String _normalizeApiFormat(String? value) {
    return switch (value) {
      'volcengine-ark' => 'volcengine-ark',
      'ollama' => 'ollama',
      'openai-compatible' => 'openai-compatible',
      // Compatibility for early local settings saved before API format became a dropdown.
      'volcengine' || 'ark' || 'doubao' || '豆包' || '方舟' => 'volcengine-ark',
      'openai' || 'openai compatible' => 'openai-compatible',
      _ => 'openai-compatible',
    };
  }

  Future<void> _pickImage(ImageSource source) async {
    try {
      final image = await _imagePicker.pickImage(
        source: source,
        maxWidth: 1280,
        imageQuality: 76,
      );
      if (image == null) return;

      final bytes = await image.readAsBytes();
      setState(() {
        _selectedImageBytes = bytes;
        _selectedImageBase64 = base64Encode(bytes);
        _selectedImageName = image.name;
        _error = null;
      });
    } catch (error) {
      setState(() {
        _error = '图片读取失败：$error';
      });
    }
  }

  Future<void> _recognize() async {
    if (_selectedImageBase64 == null) {
      setState(() {
        _error = '请先选择图片或拍照';
      });
      return;
    }

    await _run(() async {
      final runtime = _runtimeConfig();
      final result = await _api.recognize(_selectedImageBase64!, runtime);
      final suggestions = await _api.generateSuggestions(
        products: result.products,
        runtime: runtime,
      );
      setState(() {
        _hasSearched = true;
        _recognition = result;
        _products = result.products;
        _suggestionBaseProducts = result.products;
        _naturalFilterProducts = const [];
        _stats = result.stats;
        _searchMeta = result.search;
        _suggestions = suggestions;
        _activeSuggestionId = null;
        _naturalFilterConditions = null;
        _activeSuggestionConditions = null;
        _conditions = null;
      });
    });
  }

  Future<void> _filter() async {
    await _run(() async {
      final result = await _api.parseFilter(
        _filterController.text,
        base: _filterBase(),
        runtime: _runtimeConfig(),
      );
      setState(() {
        _hasSearched = true;
        _products = result.products;
        _naturalFilterProducts = result.products;
        _stats = result.stats;
        _searchMeta = result.search;
        _activeSuggestionId = null;
        _naturalFilterConditions = result.conditions;
        _activeSuggestionConditions = null;
        _conditions = _combinedConditions();
      });
    });
  }

  Future<void> _correctAttribute(String attribute, String currentValue) async {
    final recognition = _recognition;
    if (recognition == null) return;

    final value = await showDialog<String>(
      context: context,
      builder: (context) {
        final controller = TextEditingController(
          text: currentValue == '-' ? '' : currentValue,
        );
        return AlertDialog(
          title: const Text('修正识别属性'),
          content: TextField(
            controller: controller,
            autofocus: true,
            decoration: const InputDecoration(border: OutlineInputBorder()),
            onSubmitted: (value) => Navigator.of(context).pop(value),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('取消'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(context).pop(controller.text),
              child: const Text('应用'),
            ),
          ],
        );
      },
    );

    final normalized = value?.trim();
    if (normalized == null || normalized.isEmpty) return;

    await _run(() async {
      final runtime = _runtimeConfig();
      final result = await _api.correctProduct(
        recognition.attributes,
        attribute: attribute,
        value: normalized,
        runtime: runtime,
      );
      final suggestions = await _api.generateSuggestions(
        products: result.products,
        runtime: runtime,
      );
      setState(() {
        _recognition = recognition.copyWith(attributes: result.attributes);
        _products = result.products;
        _suggestionBaseProducts = result.products;
        _naturalFilterProducts = const [];
        _stats = result.stats;
        _searchMeta = result.search;
        _suggestions = suggestions;
        _activeSuggestionId = null;
        _naturalFilterConditions = null;
        _activeSuggestionConditions = null;
        _conditions = null;
        _hasSearched = true;
      });
    });
  }

  Map<String, dynamic>? _filterBase() {
    final attributes = _recognition?.attributes;
    if (attributes == null) {
      return null;
    }

    return {
      'category': attributes.category,
      if (attributes.brand != null) 'brand': attributes.brand,
      if (attributes.model != null) 'model': attributes.model,
      'limit': 50,
    };
  }

  List<String> _stringListParam(Map<String, dynamic> params, String key) {
    final value = params[key];
    if (value is List) {
      return value
          .map((item) => item.toString().trim())
          .where((item) => item.isNotEmpty)
          .toList();
    }
    if (value is String && value.trim().isNotEmpty) {
      return [value.trim()];
    }
    return const [];
  }

  List<_SuggestionAttributeFilter> _attributeFilters(
    Map<String, dynamic> params,
  ) {
    final rawFilters = params['filters'];
    if (rawFilters is! List) return const [];

    return rawFilters
        .whereType<Map>()
        .map((item) {
          final field = item['field']?.toString().trim();
          final value = item['value']?.toString().trim();
          if (field == null || field.isEmpty || value == null || value.isEmpty) {
            return null;
          }
          return _SuggestionAttributeFilter(field: field, value: value);
        })
        .whereType<_SuggestionAttributeFilter>()
        .toList();
  }

  bool _matchesSuggestionFilters(
    Product product, {
    required List<String> storeTypes,
    required double? ratingMin,
    required List<_SuggestionAttributeFilter> filters,
  }) {
    final matchesStore =
        storeTypes.isEmpty || storeTypes.contains(product.storeType);
    final matchesRating = ratingMin == null || product.rating >= ratingMin;
    final matchesAttributes = filters.every(
      (filter) => product.attributeValue(filter.field) == filter.value,
    );
    return matchesStore && matchesRating && matchesAttributes;
  }

  List<Product> _suggestionActionBaseProducts() {
    return _naturalFilterConditions == null
        ? _suggestionBaseProducts
        : _naturalFilterProducts;
  }

  Map<String, dynamic>? _combinedConditions([
    Map<String, dynamic>? suggestionConditions,
  ]) {
    final naturalConditions = _naturalFilterConditions;
    final activeConditions =
        suggestionConditions ?? _activeSuggestionConditions;
    if (naturalConditions == null && activeConditions == null) {
      return null;
    }
    if (naturalConditions == null) {
      return activeConditions;
    }
    if (activeConditions == null) {
      return naturalConditions;
    }
    return {
      'natural_language': naturalConditions,
      'suggestion_card': activeConditions,
    };
  }

  Future<void> _applySuggestion(SuggestionCardData suggestion) async {
    final suggestionId = _suggestionIdentity(suggestion);
    final actionBaseProducts = _suggestionActionBaseProducts();
    if (_activeSuggestionId == suggestionId) {
      setState(() {
        _products = actionBaseProducts;
        _stats = ProductStats.fromProducts(_products);
        _activeSuggestionId = null;
        _activeSuggestionConditions = null;
        _conditions = _combinedConditions();
        _hasSearched = true;
      });
      return;
    }

    final storeTypes = [
      ..._stringListParam(suggestion.params, 'store_types'),
      ..._stringListParam(suggestion.params, 'storeTypes'),
    ];
    final storeType =
        suggestion.params['store_type']?.toString() ??
        suggestion.params['storeType']?.toString();
    if (storeType != null && storeType.isNotEmpty) {
      storeTypes.add(storeType);
    }
    final normalizedStoreTypes = storeTypes
        .map((value) => value.trim())
        .where((value) => value == 'official' || value == 'flagship' || value == 'regular')
        .toSet()
        .toList();
    final ratingMin = (suggestion.params['ratingMin'] as num?)?.toDouble();
    final filters = _attributeFilters(suggestion.params);
    final hasLocalFilters =
        normalizedStoreTypes.isNotEmpty || ratingMin != null || filters.isNotEmpty;

    if (suggestion.action == 'sort') {
      final sortBy = suggestion.params['sortBy']?.toString() ?? 'comprehensive';
      final order = suggestion.params['order']?.toString() ?? 'desc';
      await _run(() async {
        final result = await _api.sortProducts(
          actionBaseProducts,
          sortBy: sortBy,
          order: order,
          runtime: _runtimeConfig(),
        );
        setState(() {
          final suggestionConditions = {
            'sort': {'sortBy': sortBy, 'order': order},
          };
          _products = result.products;
          _stats = result.stats;
          _searchMeta = result.search ?? _searchMeta;
          _activeSuggestionConditions = suggestionConditions;
          _conditions = _combinedConditions(suggestionConditions);
          _activeSuggestionId = suggestionId;
          _hasSearched = true;
        });
      });
      return;
    }

    if (suggestion.action == 'filter') {
      if (!hasLocalFilters) return;
      setState(() {
        final nextConditions = <String, dynamic>{};
        _products = actionBaseProducts.where((product) {
          return _matchesSuggestionFilters(
            product,
            storeTypes: normalizedStoreTypes,
            ratingMin: ratingMin,
            filters: filters,
          );
        }).toList();
        _stats = ProductStats.fromProducts(_products);
        if (normalizedStoreTypes.isNotEmpty) {
          nextConditions['store_type'] =
              normalizedStoreTypes.length == 1
                  ? normalizedStoreTypes.first
                  : normalizedStoreTypes;
        }
        if (ratingMin != null) {
          nextConditions['rating'] = {'min': ratingMin};
        }
        for (final filter in filters) {
          nextConditions[filter.field] = filter.value;
        }
        _activeSuggestionConditions = nextConditions;
        _conditions = _combinedConditions(nextConditions);
        _activeSuggestionId = suggestionId;
        _hasSearched = true;
      });
      return;
    }

    if (suggestion.action == 'search') {
      final params = suggestion.params;
      final category = params['category']?.toString().trim();
      final color = params['color']?.toString().trim();
      setState(() {
        var nextProducts = actionBaseProducts;
        final suggestionConditions = <String, dynamic>{};
        if (category != null && category.isNotEmpty) {
          nextProducts = nextProducts
              .where((product) => product.attributeValue('category') == category)
              .toList();
          suggestionConditions['category'] = category;
        }
        if (color != null && color.isNotEmpty) {
          nextProducts = nextProducts
              .where((product) => product.attributeValue('color') == color)
              .toList();
          suggestionConditions['color'] = color;
        }
        _products = nextProducts;
        _stats = ProductStats.fromProducts(_products);
        _activeSuggestionConditions =
            suggestionConditions.isEmpty ? null : suggestionConditions;
        _conditions = _combinedConditions(_activeSuggestionConditions);
        _activeSuggestionId = suggestionId;
        _hasSearched = true;
      });
    }
  }

  String _suggestionIdentity(SuggestionCardData suggestion) {
    return '${suggestion.action}|${suggestion.title}|${jsonEncode(suggestion.params)}';
  }

  Future<void> _run(Future<void> Function() task) async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      await task();
    } catch (error) {
      setState(() {
        _error = error.toString();
      });
    } finally {
      if (mounted) {
        setState(() {
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      backgroundColor: const Color(0xFFF6F8F8),
      appBar: AppBar(
        title: const Text('Snap2Price'),
        actions: [
          IconButton(
            tooltip: '识别示例',
            onPressed: _loading ? null : _recognize,
            icon: const Icon(Icons.document_scanner_outlined),
          ),
        ],
      ),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final wide = constraints.maxWidth >= 980;
            final content = [
              _ControlPanel(
                filterController: _filterController,
                loading: _loading,
                selectedImageBytes: _selectedImageBytes,
                selectedImageName: _selectedImageName,
                recognition: _recognition,
                conditions: _conditions,
                apiBaseUrl: _apiBaseUrlController.text,
                dataSource: _dataSource,
                visionMode: _visionMode,
                textMode: _textMode,
                visionApiFormat: _visionApiFormat,
                textApiFormat: _textApiFormat,
                onConfigureRuntime: _openRuntimeSettings,
                onPickFromGallery: () => _pickImage(ImageSource.gallery),
                onTakePhoto: () => _pickImage(ImageSource.camera),
                onRecognize: _recognize,
                onFilter: _filter,
                onCorrectAttribute: _correctAttribute,
              ),
              _ResultPanel(
                products: _products,
                suggestionBaseProducts: _suggestionActionBaseProducts(),
                suggestions: _suggestions,
                activeSuggestionId: _activeSuggestionId,
                stats: _stats,
                searchMeta: _searchMeta,
                hasSearched: _hasSearched,
                loading: _loading,
                error: _error,
                onSuggestionTap: _applySuggestion,
              ),
            ];

            return Padding(
              padding: const EdgeInsets.all(16),
              child: wide
                  ? Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(
                          width: 360,
                          child: SingleChildScrollView(child: content.first),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: SingleChildScrollView(child: content.last),
                        ),
                      ],
                    )
                  : ListView(
                      children: [
                        content.first,
                        const SizedBox(height: 16),
                        content.last,
                      ],
                    ),
            );
          },
        ),
      ),
      floatingActionButton: _loading
          ? FloatingActionButton.small(
              onPressed: null,
              backgroundColor: colorScheme.surface,
              child: const SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            )
          : null,
    );
  }
}

class _ControlPanel extends StatelessWidget {
  const _ControlPanel({
    required this.filterController,
    required this.loading,
    required this.selectedImageBytes,
    required this.selectedImageName,
    required this.recognition,
    required this.conditions,
    required this.apiBaseUrl,
    required this.dataSource,
    required this.visionMode,
    required this.textMode,
    required this.visionApiFormat,
    required this.textApiFormat,
    required this.onConfigureRuntime,
    required this.onPickFromGallery,
    required this.onTakePhoto,
    required this.onRecognize,
    required this.onFilter,
    required this.onCorrectAttribute,
  });

  final TextEditingController filterController;
  final bool loading;
  final Uint8List? selectedImageBytes;
  final String? selectedImageName;
  final RecognitionData? recognition;
  final Map<String, dynamic>? conditions;
  final String apiBaseUrl;
  final String dataSource;
  final String visionMode;
  final String textMode;
  final String visionApiFormat;
  final String textApiFormat;
  final VoidCallback onConfigureRuntime;
  final VoidCallback onPickFromGallery;
  final VoidCallback onTakePhoto;
  final VoidCallback onRecognize;
  final VoidCallback onFilter;
  final void Function(String attribute, String currentValue) onCorrectAttribute;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _SectionTitle(icon: Icons.camera_alt_outlined, title: '图片识别'),
              const SizedBox(height: 12),
              _ImageInputPreview(
                bytes: selectedImageBytes,
                fileName: selectedImageName,
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: loading ? null : onPickFromGallery,
                      icon: const Icon(Icons.photo_library_outlined),
                      label: const Text('选择图片'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: loading ? null : onTakePhoto,
                      icon: const Icon(Icons.photo_camera_outlined),
                      label: const Text('拍照'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: loading ? null : onRecognize,
                  icon: const Icon(Icons.search),
                  label: const Text('识别并检索'),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        _RuntimeSettingsPanel(
          apiBaseUrl: apiBaseUrl,
          dataSource: dataSource,
          visionMode: visionMode,
          textMode: textMode,
          visionApiFormat: visionApiFormat,
          textApiFormat: textApiFormat,
          onConfigureRuntime: onConfigureRuntime,
        ),
        const SizedBox(height: 12),
        _Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _SectionTitle(icon: Icons.tune, title: '自然语言筛选'),
              const SizedBox(height: 12),
              TextField(
                controller: filterController,
                decoration: const InputDecoration(
                  labelText: '筛选条件',
                  hintText: '例如：5000元以内黑色Apple',
                  border: OutlineInputBorder(),
                ),
                onSubmitted: (_) {
                  if (!loading) onFilter();
                },
              ),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: loading ? null : onFilter,
                icon: const Icon(Icons.filter_alt_outlined),
                label: const Text('应用筛选'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (recognition != null)
          _Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _SectionTitle(icon: Icons.fact_check_outlined, title: '识别属性'),
                const SizedBox(height: 12),
                _RecognitionAIStatus(info: recognition!.ai),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _InfoChip(
                      label: '类目',
                      value: recognition!.attributes.category,
                      onTap: loading
                          ? null
                          : () => onCorrectAttribute(
                              'category',
                              recognition!.attributes.category,
                            ),
                    ),
                    _InfoChip(
                      label: '品牌',
                      value: recognition!.attributes.brand ?? '-',
                      onTap: loading
                          ? null
                          : () => onCorrectAttribute(
                              'brand',
                              recognition!.attributes.brand ?? '',
                            ),
                    ),
                    _InfoChip(
                      label: '型号',
                      value: recognition!.attributes.model ?? '-',
                      onTap: loading
                          ? null
                          : () => onCorrectAttribute(
                              'model',
                              recognition!.attributes.model ?? '',
                            ),
                    ),
                    _InfoChip(
                      label: '置信度',
                      value:
                          '${(recognition!.attributes.confidence * 100).round()}%',
                    ),
                  ],
                ),
              ],
            ),
          ),
        if (conditions != null) ...[
          const SizedBox(height: 12),
          _Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _SectionTitle(icon: Icons.rule, title: '已应用条件'),
                const SizedBox(height: 12),
                Text(
                  const JsonEncoder.withIndent('  ').convert(conditions),
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class _RuntimeSettingsPanel extends StatelessWidget {
  const _RuntimeSettingsPanel({
    required this.apiBaseUrl,
    required this.dataSource,
    required this.visionMode,
    required this.textMode,
    required this.visionApiFormat,
    required this.textApiFormat,
    required this.onConfigureRuntime,
  });

  final String apiBaseUrl;
  final String dataSource;
  final String visionMode;
  final String textMode;
  final String visionApiFormat;
  final String textApiFormat;
  final VoidCallback onConfigureRuntime;

  @override
  Widget build(BuildContext context) {
    return _Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _SectionTitle(icon: Icons.settings_outlined, title: 'Settings'),
          const SizedBox(height: 12),
          _RuntimeSummaryRow(label: 'Backend API', value: apiBaseUrl),
          const SizedBox(height: 8),
          _RuntimeSummaryRow(
            label: 'Product data source',
            value: dataSource,
            uppercase: true,
          ),
          const SizedBox(height: 8),
          _RuntimeSummaryRow(
            label: 'Vision processing',
            value: '$visionMode · $visionApiFormat',
            uppercase: true,
          ),
          const SizedBox(height: 8),
          _RuntimeSummaryRow(
            label: 'Suggestions and filters',
            value: '$textMode · $textApiFormat',
            uppercase: true,
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: onConfigureRuntime,
              icon: const Icon(Icons.lock_outline),
              label: const Text('Configure runtime'),
            ),
          ),
        ],
      ),
    );
  }
}

class _RuntimeSummaryRow extends StatelessWidget {
  const _RuntimeSummaryRow({
    required this.label,
    required this.value,
    this.uppercase = false,
  });

  final String label;
  final String value;
  final bool uppercase;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(flex: 2, child: Text(label)),
        const SizedBox(width: 8),
        Flexible(
          flex: 3,
          child: Align(
            alignment: Alignment.centerRight,
            child: Chip(
              label: Text(
                uppercase ? value.toUpperCase() : value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              visualDensity: VisualDensity.compact,
            ),
          ),
        ),
      ],
    );
  }
}

class _RecognitionAIStatus extends StatelessWidget {
  const _RecognitionAIStatus({required this.info});

  final RecognitionAIInfo info;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final color = info.usedFallback
        ? colorScheme.errorContainer
        : colorScheme.secondaryContainer;
    final textColor = info.usedFallback
        ? colorScheme.onErrorContainer
        : colorScheme.onSecondaryContainer;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'AI: requested ${info.requestedMode.toUpperCase()} · active ${info.activeProvider.toUpperCase()}',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: textColor,
              fontWeight: FontWeight.w600,
            ),
          ),
          if (info.usedFallback && info.fallbackReason != null) ...[
            const SizedBox(height: 4),
            Text(
              'Fallback: ${info.fallbackReason}',
              style: Theme.of(
                context,
              ).textTheme.bodySmall?.copyWith(color: textColor),
            ),
          ],
        ],
      ),
    );
  }
}

class _AiModeFields extends StatelessWidget {
  const _AiModeFields({
    required this.title,
    required this.mode,
    required this.apiFormat,
    required this.baseUrlController,
    required this.modelController,
    required this.apiKeyController,
    required this.onModeChanged,
    required this.onApiFormatChanged,
  });

  final String title;
  final String mode;
  final String apiFormat;
  final TextEditingController baseUrlController;
  final TextEditingController modelController;
  final TextEditingController apiKeyController;
  final ValueChanged<String> onModeChanged;
  final ValueChanged<String> onApiFormatChanged;

  @override
  Widget build(BuildContext context) {
    final enabled = mode == 'llm';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: Theme.of(context).textTheme.titleSmall),
        const SizedBox(height: 8),
        SegmentedButton<String>(
          segments: const [
            ButtonSegment(value: 'mock', label: Text('Mock')),
            ButtonSegment(value: 'llm', label: Text('LLM')),
          ],
          selected: {mode},
          onSelectionChanged: (values) => onModeChanged(values.first),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          initialValue: apiFormat,
          decoration: const InputDecoration(
            labelText: 'API format',
            border: OutlineInputBorder(),
          ),
          items: const [
            DropdownMenuItem(
              value: 'volcengine-ark',
              child: Text('Volcengine Ark / Doubao'),
            ),
            DropdownMenuItem(
              value: 'openai-compatible',
              child: Text('OpenAI-compatible'),
            ),
            DropdownMenuItem(value: 'ollama', child: Text('Ollama native')),
          ],
          onChanged: enabled
              ? (value) {
                  if (value != null) onApiFormatChanged(value);
                }
              : null,
        ),
        const SizedBox(height: 8),
        TextField(
          controller: baseUrlController,
          enabled: enabled,
          decoration: const InputDecoration(
            labelText: 'Base URL',
            border: OutlineInputBorder(),
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: modelController,
          enabled: enabled,
          decoration: const InputDecoration(
            labelText: 'Model',
            border: OutlineInputBorder(),
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: apiKeyController,
          enabled: enabled,
          obscureText: true,
          decoration: const InputDecoration(
            labelText: 'API key',
            border: OutlineInputBorder(),
          ),
        ),
      ],
    );
  }
}

class _ImageInputPreview extends StatelessWidget {
  const _ImageInputPreview({required this.bytes, required this.fileName});

  final Uint8List? bytes;
  final String? fileName;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 188,
      width: double.infinity,
      decoration: BoxDecoration(
        color: const Color(0xFFF4FAF9),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: const Color(0xFFD5E5E2)),
      ),
      clipBehavior: Clip.antiAlias,
      child: bytes == null
          ? const Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.add_photo_alternate_outlined, size: 42),
                SizedBox(height: 10),
                Text('选择图片或拍照'),
              ],
            )
          : Stack(
              fit: StackFit.expand,
              children: [
                Image.memory(bytes!, fit: BoxFit.cover),
                Positioned(
                  left: 8,
                  right: 8,
                  bottom: 8,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.58),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 6,
                      ),
                      child: Text(
                        fileName ?? '已选择图片',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white),
                      ),
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}

class _ResultPanel extends StatelessWidget {
  const _ResultPanel({
    required this.products,
    required this.suggestionBaseProducts,
    required this.suggestions,
    required this.activeSuggestionId,
    required this.stats,
    required this.searchMeta,
    required this.hasSearched,
    required this.loading,
    required this.error,
    required this.onSuggestionTap,
  });

  final List<Product> products;
  final List<Product> suggestionBaseProducts;
  final List<SuggestionCardData> suggestions;
  final String? activeSuggestionId;
  final ProductStats? stats;
  final SearchMeta? searchMeta;
  final bool hasSearched;
  final bool loading;
  final String? error;
  final ValueChanged<SuggestionCardData> onSuggestionTap;

  @override
  Widget build(BuildContext context) {
    if (error != null) {
      return _Panel(
        child: Row(
          children: [
            const Icon(Icons.error_outline, color: Colors.red),
            const SizedBox(width: 8),
            Expanded(child: Text(error!)),
          ],
        ),
      );
    }

    if (products.isEmpty && !loading && !hasSearched) {
      return const _Panel(child: _InitialEmptyState());
    }

    if (loading) {
      return const _Panel(child: _RecognitionLoadingState());
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (suggestions.isNotEmpty)
          _Panel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const _SectionTitle(icon: Icons.auto_awesome, title: '智能建议'),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: suggestions
                      .map(
                        (item) {
                          final displayItem = _suggestionWithCurrentCounts(item);
                          return _SuggestionCard(
                            item: displayItem,
                            applied:
                                _suggestionIdentity(item) == activeSuggestionId,
                            onTap: () => onSuggestionTap(item),
                          );
                        },
                      )
                      .toList(),
                ),
              ],
            ),
          ),
        if (suggestions.isNotEmpty) const SizedBox(height: 12),
        if (stats != null && stats!.totalCount > 0)
          _PriceStatsPanel(stats: stats!),
        if (stats != null && stats!.totalCount > 0) const SizedBox(height: 12),
        if (searchMeta != null) _SearchMetaNotice(meta: searchMeta!),
        if (searchMeta != null) const SizedBox(height: 12),
        _Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _SectionTitle(
                icon: Icons.shopping_bag_outlined,
                title: '商品结果（${products.length}）',
              ),
              const SizedBox(height: 12),
              if (products.isEmpty)
                const _NoResultsState()
              else
                ...products
                    .map(
                      (product) => _ProductTileSpacing(
                        child: _ProductTile(product: product),
                      ),
                    ),
            ],
          ),
        ),
      ],
    );
  }

  SuggestionCardData _suggestionWithCurrentCounts(SuggestionCardData item) {
    final storeTypes = [
      ..._stringListParam(item.params, 'store_types'),
      ..._stringListParam(item.params, 'storeTypes'),
    ];
    final storeType =
        item.params['store_type']?.toString() ??
        item.params['storeType']?.toString();
    if (storeType != null && storeType.isNotEmpty) {
      storeTypes.add(storeType);
    }
    final normalizedStoreTypes = storeTypes
        .map((value) => value.trim())
        .where(
          (value) =>
              value == 'official' || value == 'flagship' || value == 'regular',
        )
        .toSet()
        .toList();

    if (normalizedStoreTypes.isNotEmpty) {
      final countSource = suggestionBaseProducts.isEmpty
          ? products
          : suggestionBaseProducts;
      final count = countSource
          .where((product) => normalizedStoreTypes.contains(product.storeType))
          .length;
      return SuggestionCardData(
        title: item.title,
        description: '当前结果中有 $count 个符合店铺类型的商品',
        action: item.action,
        params: item.params,
      );
    }

    final ratingMin = (item.params['ratingMin'] as num?)?.toDouble();
    if (ratingMin != null) {
      final countSource = suggestionBaseProducts.isEmpty
          ? products
          : suggestionBaseProducts;
      final count = countSource
          .where((product) => product.rating >= ratingMin)
          .length;
      return SuggestionCardData(
        title: item.title,
        description: '当前结果中有 $count 个评分不低于 $ratingMin 的商品',
        action: item.action,
        params: item.params,
      );
    }

    return item;
  }

  List<String> _stringListParam(Map<String, dynamic> params, String key) {
    final value = params[key];
    if (value is List) {
      return value
          .map((item) => item.toString().trim())
          .where((item) => item.isNotEmpty)
          .toList();
    }
    if (value is String && value.trim().isNotEmpty) {
      return [value.trim()];
    }
    return const [];
  }

  String _suggestionIdentity(SuggestionCardData suggestion) {
    return '${suggestion.action}|${suggestion.title}|${jsonEncode(suggestion.params)}';
  }
}

class _SearchMetaNotice extends StatelessWidget {
  const _SearchMetaNotice({required this.meta});

  final SearchMeta meta;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final icon = meta.relaxed
        ? Icons.travel_explore_outlined
        : Icons.check_circle_outline;
    final title = meta.relaxed ? '已放宽部分检索条件' : '按完整条件匹配';
    final detail = meta.relaxed
        ? '放宽：${meta.localizedRelaxedFields.join('、')} · ${meta.strategyLabel}'
        : meta.strategyLabel;

    return _Panel(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            icon,
            color: meta.relaxed ? Colors.orange.shade700 : scheme.primary,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 4),
                Text(detail, style: TextStyle(color: Colors.grey.shade700)),
              ],
            ),
          ),
        ],
      ),
    );
  }

}

class _PriceStatsPanel extends StatelessWidget {
  const _PriceStatsPanel({required this.stats});

  final ProductStats stats;

  @override
  Widget build(BuildContext context) {
    final platforms = stats.platformStats.entries.toList()
      ..sort(
        (left, right) =>
            left.value.lowestPrice.compareTo(right.value.lowestPrice),
      );

    return _Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _SectionTitle(icon: Icons.compare_arrows, title: '跨平台比价'),
          const SizedBox(height: 12),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _StatTile(label: '最低价', value: '¥${stats.lowestPrice ?? '-'}'),
              _StatTile(label: '均价', value: '¥${stats.averagePrice ?? '-'}'),
              _StatTile(label: '商品数', value: '${stats.totalCount}'),
            ],
          ),
          if (platforms.isNotEmpty) const SizedBox(height: 12),
          if (platforms.isNotEmpty)
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: platforms
                  .map(
                    (entry) => _PlatformStatTile(
                      platform: entry.key,
                      stats: entry.value,
                    ),
                  )
                  .toList(),
            ),
        ],
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 104,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 4),
          Text(
            value,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
              color: const Color(0xFF0F766E),
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _PlatformStatTile extends StatelessWidget {
  const _PlatformStatTile({required this.platform, required this.stats});

  final String platform;
  final PlatformStats stats;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 168,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFFF7FAF9),
        border: Border.all(color: const Color(0xFFE0E7E7)),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(platform, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 6),
          Text('最低 ¥${stats.lowestPrice}'),
          Text('均价 ¥${stats.averagePrice} · ${stats.count} 件'),
        ],
      ),
    );
  }
}

class _ProductTile extends StatefulWidget {
  const _ProductTile({required this.product});

  final Product product;

  @override
  State<_ProductTile> createState() => _ProductTileState();
}

class _ProductTileState extends State<_ProductTile> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final product = widget.product;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () => setState(() => _expanded = !_expanded),
        borderRadius: BorderRadius.circular(8),
        child: Ink(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFFF9FBFB),
            border: Border.all(color: const Color(0xFFE1E7E7)),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _ProductThumb(product: product),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          product.title,
                          maxLines: _expanded ? 4 : 2,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleSmall,
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: [
                            _Meta(label: product.categoryLabel),
                            _Meta(label: product.platform),
                            _Meta(label: product.storeName),
                            _Meta(label: product.storeTypeLabel),
                            _Meta(label: '销量 ${product.sales}'),
                            _Meta(label: '评分 ${product.rating}'),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '¥${product.price}',
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(
                              color: const Color(0xFFB42318),
                              fontWeight: FontWeight.w700,
                            ),
                      ),
                      const SizedBox(height: 10),
                      Icon(
                        _expanded
                            ? Icons.keyboard_arrow_up
                            : Icons.keyboard_arrow_down,
                        color: const Color(0xFF5F6F6D),
                      ),
                    ],
                  ),
                ],
              ),
              if (_expanded) ...[
                const SizedBox(height: 12),
                const Divider(height: 1),
                const SizedBox(height: 12),
                _ProductDetails(product: product),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _ProductThumb extends StatelessWidget {
  const _ProductThumb({required this.product});

  final Product product;

  @override
  Widget build(BuildContext context) {
    final imageUrl = product.imageUrl;

    return ClipRRect(
      borderRadius: BorderRadius.circular(8),
      child: Container(
        width: 56,
        height: 56,
        color: const Color(0xFFE4F2F0),
        child: imageUrl == null
            ? const Icon(Icons.inventory_2_outlined)
            : Image.network(
                imageUrl,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) =>
                    const Icon(Icons.broken_image_outlined),
              ),
      ),
    );
  }
}

class _ProductDetails extends StatelessWidget {
  const _ProductDetails({required this.product});

  final Product product;

  @override
  Widget build(BuildContext context) {
    final details = [
      _DetailItem(label: '类目', value: product.attributeValue('category')),
      _DetailItem(label: '品牌', value: product.attributeValue('brand')),
      _DetailItem(label: '型号', value: product.attributeValue('model')),
      _DetailItem(label: '颜色', value: product.attributeValue('color')),
      _DetailItem(label: '尺寸', value: product.attributeValue('size')),
      _DetailItem(label: '平台', value: product.platform),
      _DetailItem(label: '店铺', value: product.storeName),
      _DetailItem(label: '店铺类型', value: product.storeTypeLabel),
      _DetailItem(label: '原价', value: product.originalPriceLabel),
      _DetailItem(label: '评论数', value: product.reviewCountLabel),
    ].where((item) => item.value != null && item.value!.isNotEmpty).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (details.isNotEmpty)
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: details
                .map(
                  (item) => _DetailChip(
                    label: item.label,
                    value: item.value!,
                  ),
                )
                .toList(),
          ),
        if (product.productUrl != null) ...[
          const SizedBox(height: 12),
          _ProductLinkTile(url: product.productUrl!),
        ],
        if (product.description != null) ...[
          const SizedBox(height: 12),
          Text(
            product.description!,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: const Color(0xFF425351)),
          ),
        ],
        if (product.match != null) ...[
          const SizedBox(height: 12),
          _MatchExplanation(match: product.match!),
        ],
      ],
    );
  }
}

class _MatchExplanation extends StatelessWidget {
  const _MatchExplanation({required this.match});

  final ProductMatchDetails match;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFF3F8F7),
        border: Border.all(color: const Color(0xFFD5E5E2)),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.rule_folder_outlined, size: 18),
              const SizedBox(width: 8),
              Text(
                '匹配说明',
                style: Theme.of(context).textTheme.titleSmall,
              ),
              const Spacer(),
              Text(
                '相关度 ${match.scoreLabel}',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: const Color(0xFF0F766E),
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          if (match.reasons.isNotEmpty) ...[
            const SizedBox(height: 8),
            ...match.reasons.map(
              (reason) => Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('• '),
                    Expanded(child: Text(reason)),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _DetailItem {
  const _DetailItem({required this.label, required this.value});

  final String label;
  final String? value;
}

class _DetailChip extends StatelessWidget {
  const _DetailChip({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFFFF),
        border: Border.all(color: const Color(0xFFD5E5E2)),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        '$label：$value',
        style: Theme.of(context).textTheme.bodySmall,
      ),
    );
  }
}

class _ProductLinkTile extends StatelessWidget {
  const _ProductLinkTile({required this.url});

  final String url;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFFFFFF),
        border: Border.all(color: const Color(0xFFD5E5E2)),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        children: [
          const Icon(Icons.link, size: 18, color: Color(0xFF0F766E)),
          const SizedBox(width: 8),
          Expanded(
            child: SelectableText(
              url,
              maxLines: 2,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: const Color(0xFF0F766E),
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          const SizedBox(width: 8),
          IconButton(
            tooltip: '复制商品链接',
            icon: const Icon(Icons.copy, size: 18),
            onPressed: () async {
              await Clipboard.setData(ClipboardData(text: url));
              if (!context.mounted) return;
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('商品链接已复制')),
              );
            },
          ),
        ],
      ),
    );
  }
}

class _ProductTileSpacing extends StatelessWidget {
  const _ProductTileSpacing({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: child,
    );
  }
}

class _SuggestionCard extends StatelessWidget {
  const _SuggestionCard({
    required this.item,
    required this.applied,
    required this.onTap,
  });

  final SuggestionCardData item;
  final bool applied;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final borderColor = applied ? const Color(0xFF0F766E) : const Color(0xFFD5E5E2);
    final backgroundColor = applied ? const Color(0xFFEFF8F6) : Colors.white;
    final actionLabel = _actionLabel(item.action, applied: applied);

    return SizedBox(
      width: 240,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(8),
          child: Ink(
            decoration: BoxDecoration(
              color: backgroundColor,
              border: Border.all(color: borderColor, width: applied ? 1.6 : 1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          item.title,
                          style: Theme.of(context).textTheme.titleSmall,
                        ),
                      ),
                      const Icon(Icons.arrow_forward_ios, size: 14),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    item.description,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 10),
                  _SuggestionStateBadge(
                    label: actionLabel,
                    applied: applied,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  String _actionLabel(String action, {required bool applied}) {
    return switch (action) {
      'sort' => applied ? '已应用排序' : '点击排序',
      'filter' => applied ? '已应用筛选' : '点击筛选',
      'search' => applied ? '已应用收窄' : '点击收窄',
      _ => applied ? '已应用' : '点击应用',
    };
  }
}

class _SuggestionStateBadge extends StatelessWidget {
  const _SuggestionStateBadge({required this.label, required this.applied});

  final String label;
  final bool applied;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: applied ? const Color(0xFF0F766E) : const Color(0xFFF3F8F7),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          color: applied ? const Color(0xFF0F766E) : const Color(0xFFD5E5E2),
        ),
      ),
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: applied ? Colors.white : const Color(0xFF425351),
          fontWeight: applied ? FontWeight.w700 : FontWeight.w500,
        ),
      ),
    );
  }
}

class _Panel extends StatelessWidget {
  const _Panel({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: const Color(0xFFE0E7E7)),
      ),
      child: child,
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.icon, required this.title});

  final IconData icon;
  final String title;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 20),
        const SizedBox(width: 8),
        Text(title, style: Theme.of(context).textTheme.titleMedium),
      ],
    );
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({required this.label, required this.value, this.onTap});

  final String label;
  final String value;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    if (onTap == null) {
      return Chip(label: Text('$label：$value'));
    }
    return ActionChip(
      avatar: const Icon(Icons.edit_outlined, size: 16),
      label: Text('$label：$value'),
      onPressed: onTap,
    );
  }
}

class _Meta extends StatelessWidget {
  const _Meta({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Text(
      label,
      style: Theme.of(
        context,
      ).textTheme.bodySmall?.copyWith(color: const Color(0xFF5F6F6D)),
    );
  }
}

class _InitialEmptyState extends StatelessWidget {
  const _InitialEmptyState();

  @override
  Widget build(BuildContext context) {
    return const SizedBox(
      height: 260,
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.document_scanner_outlined, size: 40),
            SizedBox(height: 12),
            Text('输入图片描述并开始识别'),
          ],
        ),
      ),
    );
  }
}

class _RecognitionLoadingState extends StatelessWidget {
  const _RecognitionLoadingState();

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return SizedBox(
      height: 260,
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              width: 42,
              height: 42,
              child: CircularProgressIndicator(
                strokeWidth: 3,
                color: scheme.primary,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              '正在识别商品',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Text(
              '正在分析图片并检索相似商品',
              style: Theme.of(
                context,
              ).textTheme.bodyMedium?.copyWith(color: const Color(0xFF5F6F6D)),
            ),
          ],
        ),
      ),
    );
  }
}

class _NoResultsState extends StatelessWidget {
  const _NoResultsState();

  @override
  Widget build(BuildContext context) {
    return const SizedBox(
      height: 180,
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.search_off_outlined, size: 40),
            SizedBox(height: 12),
            Text('没有找到符合条件的商品'),
            SizedBox(height: 6),
            Text('可以放宽价格、品牌或颜色条件后再试'),
          ],
        ),
      ),
    );
  }
}

class ApiClient {
  static const String defaultBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:3000/api/v1',
  );

  ApiClient({String? baseUrl}) : _baseUrl = normalizeBaseUrl(baseUrl);

  String _baseUrl;

  String get baseUrl => _baseUrl;

  set baseUrl(String value) {
    _baseUrl = normalizeBaseUrl(value);
  }

  static String normalizeBaseUrl(String? value) {
    final trimmed = value?.trim();
    if (trimmed == null || trimmed.isEmpty) {
      return defaultBaseUrl;
    }
    return trimmed.replaceFirst(RegExp(r'/+$'), '');
  }

  Future<RecognitionData> recognize(
    String image,
    RuntimeConfigData runtime,
  ) async {
    final json = await _post('/product/recognize', {
      'image': image,
      'runtime': runtime.toJson(),
    });
    return RecognitionData.fromJson(json['data'] as Map<String, dynamic>);
  }

  Future<FilterResult> parseFilter(
    String query, {
    Map<String, dynamic>? base,
    required RuntimeConfigData runtime,
  }) async {
    final body = <String, dynamic>{'query': query, 'runtime': runtime.toJson()};
    if (base != null) {
      body['base'] = base;
    }
    final json = await _post('/filter/parse', body);
    return FilterResult.fromJson(json['data'] as Map<String, dynamic>);
  }

  Future<List<SuggestionCardData>> generateSuggestions({
    List<Product>? products,
    String? category,
    required RuntimeConfigData runtime,
  }) async {
    final body = <String, dynamic>{'limit': 20, 'runtime': runtime.toJson()};
    if (products != null) {
      body['products'] = products.map((product) => product.toJson()).toList();
    }
    if (category != null) {
      body['category'] = category;
    }
    final json = await _post('/suggestion/generate', body);
    final data = json['data'] as Map<String, dynamic>;
    final suggestions = data['suggestions'] as List<dynamic>;
    return suggestions
        .map(
          (item) => SuggestionCardData.fromJson(item as Map<String, dynamic>),
        )
        .toList();
  }

  Future<ProductListResult> sortProducts(
    List<Product> products, {
    required String sortBy,
    required String order,
    required RuntimeConfigData runtime,
  }) async {
    final json = await _post('/product/sort', {
      'products': products.map((product) => product.toJson()).toList(),
      'sortBy': sortBy,
      'order': order,
      'limit': products.isEmpty ? 1 : products.length,
      'runtime': runtime.toJson(),
    });
    final data = json['data'] as Map<String, dynamic>;
    return ProductListResult.fromJson(data);
  }

  Future<CorrectionResult> correctProduct(
    ProductAttributes attributes, {
    required String attribute,
    required String value,
    required RuntimeConfigData runtime,
  }) async {
    final json = await _post('/product/correct', {
      'attributes': attributes.toJson(),
      'attribute': attribute,
      'value': value,
      'limit': 50,
      'runtime': runtime.toJson(),
    });
    return CorrectionResult.fromJson(json['data'] as Map<String, dynamic>);
  }

  Future<Map<String, dynamic>> _post(
    String path,
    Map<String, dynamic> body,
  ) async {
    final response = await http.post(
      Uri.parse('$baseUrl$path'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode(body),
    );

    final json = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode >= 400 || json['success'] != true) {
      final error = json['error'] as Map<String, dynamic>?;
      throw Exception(error?['message'] ?? '请求失败');
    }
    return json;
  }
}

class RuntimeConfigData {
  const RuntimeConfigData({
    required this.apiBaseUrl,
    required this.dataSource,
    required this.vision,
    required this.text,
  });

  final String apiBaseUrl;
  final String dataSource;
  final AiRuntimeData vision;
  final AiRuntimeData text;

  Map<String, dynamic> toJson() {
    return {
      'dataSource': dataSource,
      'vision': vision.toJson(),
      'text': text.toJson(),
    };
  }
}

class AiRuntimeData {
  const AiRuntimeData({
    required this.mode,
    required this.apiFormat,
    required this.baseUrl,
    required this.apiKey,
    required this.model,
  });

  final String mode;
  final String apiFormat;
  final String baseUrl;
  final String apiKey;
  final String model;

  Map<String, dynamic> toJson() {
    return {
      'mode': mode,
      'apiFormat': apiFormat,
      if (baseUrl.isNotEmpty) 'baseUrl': baseUrl,
      if (apiKey.isNotEmpty) 'apiKey': apiKey,
      if (model.isNotEmpty) 'model': model,
    };
  }
}

class SearchMeta {
  const SearchMeta({
    required this.strategy,
    required this.relaxed,
    required this.relaxedFields,
  });

  final String strategy;
  final bool relaxed;
  final List<String> relaxedFields;

  List<String> get localizedRelaxedFields {
    if (relaxedFields.isEmpty) return const ['无'];
    return relaxedFields.map(_localizedField).toList();
  }

  String get strategyLabel {
    return switch (strategy) {
      'full-query' => '完整条件',
      'brand-category' => '品牌与类目',
      'category-keywords' => '类目与关键词',
      'keywords-only' => '关键词召回',
      'category-only' => '类目召回',
      _ => strategy,
    };
  }

  factory SearchMeta.fromJson(Map<String, dynamic> json) {
    return SearchMeta(
      strategy: json['strategy'] as String? ?? 'full-query',
      relaxed: json['relaxed'] as bool? ?? false,
      relaxedFields: (json['relaxedFields'] as List<dynamic>? ?? const [])
          .map((item) => item.toString())
          .toList(),
    );
  }

  static String _localizedField(String field) {
    return switch (field) {
      'category' => '类目',
      'brand' => '品牌',
      'model' => '型号',
      'color' => '颜色',
      'keywords' => '关键词',
      _ => field,
    };
  }
}

class RecognitionData {
  const RecognitionData({
    required this.sessionId,
    required this.attributes,
    required this.products,
    required this.stats,
    required this.search,
    required this.ai,
  });

  final String sessionId;
  final ProductAttributes attributes;
  final List<Product> products;
  final ProductStats stats;
  final SearchMeta search;
  final RecognitionAIInfo ai;

  factory RecognitionData.fromJson(Map<String, dynamic> json) {
    final products = json['products'] as List<dynamic>;
    return RecognitionData(
      sessionId: json['sessionId'] as String,
      attributes: ProductAttributes.fromJson(
        json['attributes'] as Map<String, dynamic>,
      ),
      products: products
          .map((item) => Product.fromJson(item as Map<String, dynamic>))
          .toList(),
      stats: ProductStats.fromJson(json['stats'] as Map<String, dynamic>),
      search: SearchMeta.fromJson(
        (json['search'] as Map?)?.cast<String, dynamic>() ?? const {},
      ),
      ai: RecognitionAIInfo.fromJson(
        (json['ai'] as Map?)?.cast<String, dynamic>() ?? const {},
      ),
    );
  }

  RecognitionData copyWith({ProductAttributes? attributes}) {
    return RecognitionData(
      sessionId: sessionId,
      attributes: attributes ?? this.attributes,
      products: products,
      stats: stats,
      search: search,
      ai: ai,
    );
  }
}

class RecognitionAIInfo {
  const RecognitionAIInfo({
    required this.requestedMode,
    required this.activeProvider,
    required this.usedFallback,
    required this.fallbackReason,
  });

  final String requestedMode;
  final String activeProvider;
  final bool usedFallback;
  final String? fallbackReason;

  factory RecognitionAIInfo.fromJson(Map<String, dynamic> json) {
    return RecognitionAIInfo(
      requestedMode: json['requestedMode'] as String? ?? 'mock',
      activeProvider: json['activeProvider'] as String? ?? 'mock',
      usedFallback: json['usedFallback'] as bool? ?? false,
      fallbackReason: json['fallbackReason'] as String?,
    );
  }
}

class FilterResult {
  const FilterResult({
    required this.conditions,
    required this.products,
    required this.stats,
    required this.search,
  });

  final Map<String, dynamic> conditions;
  final List<Product> products;
  final ProductStats stats;
  final SearchMeta search;

  factory FilterResult.fromJson(Map<String, dynamic> json) {
    final products = json['products'] as List<dynamic>;
    return FilterResult(
      conditions: json['conditions'] as Map<String, dynamic>,
      products: products
          .map((item) => Product.fromJson(item as Map<String, dynamic>))
          .toList(),
      stats: ProductStats.fromJson(json['stats'] as Map<String, dynamic>),
      search: SearchMeta.fromJson(
        (json['search'] as Map?)?.cast<String, dynamic>() ?? const {},
      ),
    );
  }
}

class ProductListResult {
  const ProductListResult({
    required this.products,
    required this.stats,
    required this.search,
  });

  final List<Product> products;
  final ProductStats stats;
  final SearchMeta? search;

  factory ProductListResult.fromJson(Map<String, dynamic> json) {
    final products = json['products'] as List<dynamic>;
    return ProductListResult(
      products: products
          .map((item) => Product.fromJson(item as Map<String, dynamic>))
          .toList(),
      stats: ProductStats.fromJson(json['stats'] as Map<String, dynamic>),
      search: (json['search'] as Map?) == null
          ? null
          : SearchMeta.fromJson(
              (json['search'] as Map).cast<String, dynamic>(),
            ),
    );
  }
}

class CorrectionResult {
  const CorrectionResult({
    required this.attributes,
    required this.products,
    required this.stats,
    required this.search,
  });

  final ProductAttributes attributes;
  final List<Product> products;
  final ProductStats stats;
  final SearchMeta search;

  factory CorrectionResult.fromJson(Map<String, dynamic> json) {
    final products = json['products'] as List<dynamic>;
    return CorrectionResult(
      attributes: ProductAttributes.fromJson(
        json['attributes'] as Map<String, dynamic>,
      ),
      products: products
          .map((item) => Product.fromJson(item as Map<String, dynamic>))
          .toList(),
      stats: ProductStats.fromJson(json['stats'] as Map<String, dynamic>),
      search: SearchMeta.fromJson(
        (json['search'] as Map?)?.cast<String, dynamic>() ?? const {},
      ),
    );
  }
}

class ProductStats {
  const ProductStats({
    required this.totalCount,
    required this.lowestPrice,
    required this.averagePrice,
    required this.platformStats,
  });

  final int totalCount;
  final int? lowestPrice;
  final int? averagePrice;
  final Map<String, PlatformStats> platformStats;

  factory ProductStats.fromJson(Map<String, dynamic> json) {
    final rawPlatformStats =
        json['platformStats'] as Map<String, dynamic>? ?? {};
    return ProductStats(
      totalCount: json['totalCount'] as int,
      lowestPrice: (json['lowestPrice'] as num?)?.round(),
      averagePrice: (json['averagePrice'] as num?)?.round(),
      platformStats: rawPlatformStats.map(
        (key, value) => MapEntry(
          key,
          PlatformStats.fromJson(value as Map<String, dynamic>),
        ),
      ),
    );
  }

  factory ProductStats.fromProducts(List<Product> products) {
    if (products.isEmpty) {
      return const ProductStats(
        totalCount: 0,
        lowestPrice: null,
        averagePrice: null,
        platformStats: {},
      );
    }

    final prices = products.map((product) => product.price).toList();
    final grouped = <String, List<Product>>{};
    for (final product in products) {
      grouped.putIfAbsent(product.platform, () => []).add(product);
    }

    return ProductStats(
      totalCount: products.length,
      lowestPrice: prices.reduce((left, right) => left < right ? left : right),
      averagePrice: _average(prices),
      platformStats: grouped.map(
        (platform, items) =>
            MapEntry(platform, PlatformStats.fromProducts(items)),
      ),
    );
  }
}

class PlatformStats {
  const PlatformStats({
    required this.count,
    required this.lowestPrice,
    required this.averagePrice,
  });

  final int count;
  final int lowestPrice;
  final int averagePrice;

  factory PlatformStats.fromJson(Map<String, dynamic> json) {
    return PlatformStats(
      count: json['count'] as int,
      lowestPrice: (json['lowestPrice'] as num).round(),
      averagePrice: (json['averagePrice'] as num).round(),
    );
  }

  factory PlatformStats.fromProducts(List<Product> products) {
    final prices = products.map((product) => product.price).toList();
    return PlatformStats(
      count: products.length,
      lowestPrice: prices.reduce((left, right) => left < right ? left : right),
      averagePrice: _average(prices),
    );
  }
}

int _average(List<int> values) {
  return (values.reduce((sum, value) => sum + value) / values.length).round();
}

class ProductAttributes {
  const ProductAttributes({
    required this.category,
    required this.brand,
    required this.model,
    required this.color,
    required this.size,
    required this.priceRange,
    required this.keywords,
    required this.confidence,
  });

  final String category;
  final String? brand;
  final String? model;
  final String? color;
  final String? size;
  final Map<String, dynamic>? priceRange;
  final List<String> keywords;
  final double confidence;

  factory ProductAttributes.fromJson(Map<String, dynamic> json) {
    return ProductAttributes(
      category: json['category'] as String,
      brand: json['brand'] as String?,
      model: json['model'] as String?,
      color: json['color'] as String?,
      size: json['size'] as String?,
      priceRange: json['price_range'] as Map<String, dynamic>?,
      keywords: (json['keywords'] as List<dynamic>? ?? const [])
          .map((item) => item.toString())
          .toList(),
      confidence: (json['confidence'] as num).toDouble(),
    );
  }

  Map<String, dynamic> toJson() => {
    'category': category,
    'brand': brand,
    'model': model,
    'color': color,
    'size': size,
    'price_range': priceRange,
    'keywords': keywords,
    'confidence': confidence,
  };
}

class Product {
  const Product({
    required this.title,
    required this.platform,
    required this.price,
    required this.sales,
    required this.rating,
    required this.storeType,
    required this.raw,
  });

  final String title;
  final String platform;
  final int price;
  final int sales;
  final double rating;
  final String storeType;
  final Map<String, dynamic> raw;

  factory Product.fromJson(Map<String, dynamic> json) {
    final store = json['store'] as Map<String, dynamic>;
    return Product(
      title: json['title'] as String,
      platform: json['platform'] as String,
      price: (json['price'] as num).round(),
      sales: json['sales'] as int,
      rating: (json['rating'] as num).toDouble(),
      storeType: store['type'] as String,
      raw: Map<String, dynamic>.from(json),
    );
  }

  Map<String, dynamic> toJson() => raw;

  String get categoryLabel => attributeValue('category') ?? '未分类';

  String get storeName {
    final store = raw['store'];
    if (store is Map) {
      final name = store['name']?.toString().trim();
      if (name != null && name.isNotEmpty) return name;
    }
    return '未知店铺';
  }

  String get storeTypeLabel {
    return switch (storeType) {
      'flagship' => '旗舰店',
      'official' => '官方店',
      'regular' => '普通店铺',
      _ => storeType,
    };
  }

  String? get imageUrl => _stringField(['imageUrl', 'image_url', 'image']);

  String? get productUrl => _stringField(['productUrl', 'product_url', 'url', 'link', 'source_link']);

  String? get description => _stringField(['description', 'summary']);

  String? get originalPriceLabel {
    final value = raw['original_price'];
    if (value is num && value > 0) return '¥${value.round()}';
    return null;
  }

  String? get reviewCountLabel {
    final value = raw['review_count'] ?? raw['reviews'];
    if (value is num) return value.round().toString();
    final text = value?.toString().trim();
    return text == null || text.isEmpty ? null : text;
  }

  ProductMatchDetails? get match {
    final value = raw['match'];
    if (value is! Map) return null;
    return ProductMatchDetails.fromJson(value.cast<String, dynamic>());
  }

  String? attributeValue(String field) {
    final value = switch (field) {
      'category' => raw['category'],
      'brand' => raw['brand'],
      'model' => raw['model'],
      'color' => raw['color'],
      'size' => raw['size'],
      _ => null,
    };
    final normalized = value?.toString().trim();
    return normalized == null || normalized.isEmpty ? null : normalized;
  }

  String? _stringField(List<String> fields) {
    for (final field in fields) {
      final value = raw[field]?.toString().trim();
      if (value != null && value.isNotEmpty) return value;
    }

    final attributes = raw['attributes'];
    if (attributes is Map) {
      for (final field in fields) {
        final value = attributes[field]?.toString().trim();
        if (value != null && value.isNotEmpty) return value;
      }
    }

    return null;
  }
}

class ProductMatchDetails {
  const ProductMatchDetails({required this.score, required this.reasons});

  final double score;
  final List<String> reasons;

  String get scoreLabel {
    if (score >= 10) return '高';
    if (score >= 5) return '中';
    return '参考';
  }

  factory ProductMatchDetails.fromJson(Map<String, dynamic> json) {
    return ProductMatchDetails(
      score: (json['score'] as num? ?? 0).toDouble(),
      reasons: (json['reasons'] as List<dynamic>? ?? const [])
          .map((item) => item.toString())
          .where((item) => item.isNotEmpty)
          .toList(),
    );
  }
}

class _SuggestionAttributeFilter {
  const _SuggestionAttributeFilter({required this.field, required this.value});

  final String field;
  final String value;
}

class SuggestionCardData {
  const SuggestionCardData({
    required this.title,
    required this.description,
    required this.action,
    required this.params,
  });

  final String title;
  final String description;
  final String action;
  final Map<String, dynamic> params;

  factory SuggestionCardData.fromJson(Map<String, dynamic> json) {
    return SuggestionCardData(
      title: json['title'] as String,
      description: json['description'] as String,
      action: json['action'] as String? ?? 'search',
      params: (json['params'] as Map?)?.cast<String, dynamic>() ?? const {},
    );
  }
}
