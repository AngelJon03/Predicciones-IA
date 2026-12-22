// Flutter solo presenta el catálogo. Rust evalúa las tasas del mismo motor que usa la agenda.
import 'dart:convert';
import 'dart:ffi';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

typedef TasaNativa = Pointer<Double> Function(Double, Double);
typedef Tasa = Pointer<Double> Function(double, double);

class Liga {
  final String nombre;
  final List<String> equipos;
  final List<dynamic> tasas;
  Liga(Map<String, dynamic> item)
      : nombre = item['nombre'] as String,
        equipos = List<String>.from(item['equipos'] as List),
        tasas = item['tasas'] as List;
}

Future<List<Liga>> cargar() async {
  final texto = await rootBundle.loadString('assets/catalogo.json');
  return (jsonDecode(texto) as List).map((v) => Liga(v as Map<String, dynamic>)).toList();
}

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final datos = cargar();
  runApp(MaterialApp(
    title: 'Cancha Lab',
    theme: ThemeData(colorSchemeSeed: const Color(0xffff465b), brightness: Brightness.dark),
    home: Scaffold(appBar: AppBar(title: const Text('Cancha Lab')),
      body: FutureBuilder<List<Liga>>(future: datos, builder: (context, estado) {
        if (estado.hasError) return const Center(child: Text('Catálogo no disponible'));
        if (!estado.hasData) return const Center(child: CircularProgressIndicator());
        return Panel(estado.data!);
      }))));
}

class Panel extends StatefulWidget {
  final List<Liga> ligas;
  const Panel(this.ligas, {super.key});
  @override
  State<Panel> createState() => _PanelState();
}

class _PanelState extends State<Panel> {
  int liga = 0, local = 0, visita = 1;
  final Tasa calcular = DynamicLibrary.open(Platform.isWindows ? 'cancha.dll' : 'libcancha.so')
      .lookupFunction<TasaNativa, Tasa>('desde_tasas');

  Widget elegir(String label, List<String> opciones, int valor, ValueChanged<int> cambio, [int? excluir]) =>
      DropdownButtonFormField<int>(
        key: ValueKey('$label-$liga-$valor-$excluir'),
        initialValue: valor, isExpanded: true, decoration: InputDecoration(labelText: label),
        items: [for (int i = 0; i < opciones.length; i++) if (i != excluir)
          DropdownMenuItem(value: i, child: Text(opciones[i], overflow: TextOverflow.ellipsis))],
        onChanged: (i) { if (i != null) setState(() => cambio(i)); });

  @override
  Widget build(BuildContext context) {
    final l = widget.ligas[liga];
    final par = l.tasas[local][visita] as List;
    // Copiar la salida antes de la próxima llamada al búfer nativo.
    final p = calcular((par[0] as num).toDouble(), (par[1] as num).toDouble()).asTypedList(9).toList();
    final etiquetas = [l.equipos[local], 'Empate', l.equipos[visita]];
    return Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 560),
      child: ListView(padding: const EdgeInsets.all(22), children: [
        elegir('Competición', widget.ligas.map((e) => e.nombre).toList(), liga,
          (i) { liga = i; local = 0; visita = 1; }),
        elegir('Local', l.equipos, local, (i) { if (visita == i) visita = local; local = i; }),
        elegir('Visita', l.equipos, visita, (i) => visita = i, local),
        const SizedBox(height: 32),
        const Text('Simulación a 90 minutos · Catálogo de la versión'),
        for (int i = 0; i < 3; i++) ...[
          ListTile(title: Text(etiquetas[i]), trailing: Text('${(100*p[i]).toStringAsFixed(1)} %')),
          // Solo se interpola la barra. La cifra siempre muestra el dato del motor.
          // Al cambiar de equipo se usa la posición anterior, sin llamar otra vez a Rust.
          TweenAnimationBuilder<double>(
            tween: Tween<double>(begin: 0.0, end: p[i]),
            duration: MediaQuery.disableAnimationsOf(context)
                ? Duration.zero : Duration(milliseconds: 380 + 65 * i),
            curve: Curves.easeOutCubic,
            builder: (context, valor, _) => LinearProgressIndicator(
              value: valor, minHeight: 7, borderRadius: BorderRadius.circular(8),
            ),
          ),
        ],
      ])));
  }
}
