import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';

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
  final ApiClient _api = ApiClient();
  final ImagePicker _imagePicker = ImagePicker();
  final TextEditingController _filterController = TextEditingController(
    text: '5000元以内黑色Apple',
  );

  bool _loading = false;
  bool _hasSearched = false;
  String? _selectedImageBase64;
  String? _selectedImageName;
  Uint8List? _selectedImageBytes;
  String? _error;
  RecognitionData? _recognition;
  ProductStats? _stats;
  List<Product> _products = const [];
  List<SuggestionCardData> _suggestions = const [];
  Map<String, dynamic>? _conditions;

  @override
  void dispose() {
    _filterController.dispose();
    super.dispose();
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
      final result = await _api.recognize(_selectedImageBase64!);
      final suggestions = await _api.generateSuggestions(
        category: result.attributes.category,
      );
      setState(() {
        _hasSearched = true;
        _recognition = result;
        _products = result.products;
        _stats = result.stats;
        _suggestions = suggestions;
        _conditions = null;
      });
    });
  }

  Future<void> _filter() async {
    await _run(() async {
      final result = await _api.parseFilter(
        _filterController.text,
        base: _filterBase(),
      );
      final suggestions = result.products.isEmpty
          ? [
              const SuggestionCardData(
                title: '放宽筛选条件',
                description: '当前没有匹配商品，建议减少品牌、颜色或价格限制',
                action: 'search',
                params: {},
              ),
            ]
          : await _api.generateSuggestions();
      setState(() {
        _hasSearched = true;
        _products = result.products;
        _stats = result.stats;
        _suggestions = suggestions;
        _conditions = result.conditions;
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
      final result = await _api.correctProduct(
        recognition.attributes,
        attribute: attribute,
        value: normalized,
      );
      final suggestions = await _api.generateSuggestions(
        category: result.attributes.category,
      );
      setState(() {
        _recognition = recognition.copyWith(attributes: result.attributes);
        _products = result.products;
        _stats = result.stats;
        _suggestions = suggestions;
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

  Future<void> _applySuggestion(SuggestionCardData suggestion) async {
    if (suggestion.action == 'sort') {
      final sortBy = suggestion.params['sortBy']?.toString() ?? 'comprehensive';
      final order = suggestion.params['order']?.toString() ?? 'desc';
      await _run(() async {
        final result = await _api.sortProducts(
          _products,
          sortBy: sortBy,
          order: order,
        );
        setState(() {
          _products = result.products;
          _stats = result.stats;
          _hasSearched = true;
        });
      });
      return;
    }

    if (suggestion.action == 'filter') {
      final storeType =
          suggestion.params['store_type']?.toString() ??
          suggestion.params['storeType']?.toString();
      final ratingMin = (suggestion.params['ratingMin'] as num?)?.toDouble();
      if (storeType == null && ratingMin == null) return;
      setState(() {
        final nextConditions = {...?_conditions};
        _products = _products.where((product) {
          final matchesStore =
              storeType == null || product.storeType == storeType;
          final matchesRating =
              ratingMin == null || product.rating >= ratingMin;
          return matchesStore && matchesRating;
        }).toList();
        _stats = ProductStats.fromProducts(_products);
        if (storeType != null) {
          nextConditions['store_type'] = storeType;
        }
        if (ratingMin != null) {
          nextConditions['rating'] = {'min': ratingMin};
        }
        _conditions = nextConditions;
        _hasSearched = true;
        if (_products.isEmpty) {
          _suggestions = const [
            SuggestionCardData(
              title: '放宽筛选条件',
              description: '当前没有匹配商品，建议减少品牌、颜色或价格限制',
              action: 'search',
              params: {},
            ),
          ];
        }
      });
    }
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
                onPickFromGallery: () => _pickImage(ImageSource.gallery),
                onTakePhoto: () => _pickImage(ImageSource.camera),
                onRecognize: _recognize,
                onFilter: _filter,
                onCorrectAttribute: _correctAttribute,
              ),
              _ResultPanel(
                products: _products,
                suggestions: _suggestions,
                stats: _stats,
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
                        SizedBox(width: 360, child: content.first),
                        const SizedBox(width: 16),
                        Expanded(child: content.last),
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
    required this.suggestions,
    required this.stats,
    required this.hasSearched,
    required this.loading,
    required this.error,
    required this.onSuggestionTap,
  });

  final List<Product> products;
  final List<SuggestionCardData> suggestions;
  final ProductStats? stats;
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
                        (item) => _SuggestionCard(
                          item: item,
                          onTap: () => onSuggestionTap(item),
                        ),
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
                    .take(24)
                    .map((product) => _ProductTile(product: product)),
            ],
          ),
        ),
      ],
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

class _ProductTile extends StatelessWidget {
  const _ProductTile({required this.product});

  final Product product;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFF9FBFB),
        border: Border.all(color: const Color(0xFFE1E7E7)),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: const Color(0xFFE4F2F0),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Icon(Icons.inventory_2_outlined),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    _Meta(label: product.platform),
                    _Meta(label: product.storeType),
                    _Meta(label: '销量 ${product.sales}'),
                    _Meta(label: '评分 ${product.rating}'),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Text(
            '¥${product.price}',
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
              color: const Color(0xFFB42318),
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _SuggestionCard extends StatelessWidget {
  const _SuggestionCard({required this.item, required this.onTap});

  final SuggestionCardData item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 240,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(8),
          child: Ink(
            decoration: BoxDecoration(
              border: Border.all(color: const Color(0xFFD5E5E2)),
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
                ],
              ),
            ),
          ),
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
  static const String baseUrl = 'http://localhost:3000/api/v1';

  Future<RecognitionData> recognize(String image) async {
    final json = await _post('/product/recognize', {'image': image});
    return RecognitionData.fromJson(json['data'] as Map<String, dynamic>);
  }

  Future<FilterResult> parseFilter(
    String query, {
    Map<String, dynamic>? base,
  }) async {
    final body = <String, dynamic>{'query': query};
    if (base != null) {
      body['base'] = base;
    }
    final json = await _post('/filter/parse', body);
    return FilterResult.fromJson(json['data'] as Map<String, dynamic>);
  }

  Future<List<SuggestionCardData>> generateSuggestions({
    String? category,
  }) async {
    final body = <String, dynamic>{'limit': 20};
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
  }) async {
    final json = await _post('/product/sort', {
      'products': products.map((product) => product.toJson()).toList(),
      'sortBy': sortBy,
      'order': order,
      'limit': products.isEmpty ? 1 : products.length,
    });
    final data = json['data'] as Map<String, dynamic>;
    return ProductListResult.fromJson(data);
  }

  Future<CorrectionResult> correctProduct(
    ProductAttributes attributes, {
    required String attribute,
    required String value,
  }) async {
    final json = await _post('/product/correct', {
      'attributes': attributes.toJson(),
      'attribute': attribute,
      'value': value,
      'limit': 50,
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

class RecognitionData {
  const RecognitionData({
    required this.sessionId,
    required this.attributes,
    required this.products,
    required this.stats,
  });

  final String sessionId;
  final ProductAttributes attributes;
  final List<Product> products;
  final ProductStats stats;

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
    );
  }

  RecognitionData copyWith({ProductAttributes? attributes}) {
    return RecognitionData(
      sessionId: sessionId,
      attributes: attributes ?? this.attributes,
      products: products,
      stats: stats,
    );
  }
}

class FilterResult {
  const FilterResult({
    required this.conditions,
    required this.products,
    required this.stats,
  });

  final Map<String, dynamic> conditions;
  final List<Product> products;
  final ProductStats stats;

  factory FilterResult.fromJson(Map<String, dynamic> json) {
    final products = json['products'] as List<dynamic>;
    return FilterResult(
      conditions: json['conditions'] as Map<String, dynamic>,
      products: products
          .map((item) => Product.fromJson(item as Map<String, dynamic>))
          .toList(),
      stats: ProductStats.fromJson(json['stats'] as Map<String, dynamic>),
    );
  }
}

class ProductListResult {
  const ProductListResult({required this.products, required this.stats});

  final List<Product> products;
  final ProductStats stats;

  factory ProductListResult.fromJson(Map<String, dynamic> json) {
    final products = json['products'] as List<dynamic>;
    return ProductListResult(
      products: products
          .map((item) => Product.fromJson(item as Map<String, dynamic>))
          .toList(),
      stats: ProductStats.fromJson(json['stats'] as Map<String, dynamic>),
    );
  }
}

class CorrectionResult {
  const CorrectionResult({
    required this.attributes,
    required this.products,
    required this.stats,
  });

  final ProductAttributes attributes;
  final List<Product> products;
  final ProductStats stats;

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
