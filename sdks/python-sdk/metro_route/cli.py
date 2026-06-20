import sys
import time
import json
import click
import questionary
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from rich import print as rprint
from metro_route.client import MetroRouteClient

console = Console()
client = MetroRouteClient()

def print_banner():
    banner = Text(
        "╔╦╗ ╔═╗ ╔╦╗ ╦═╗ ╔═╗      ╦═╗ ╔═╗ ╦ ╦ ╔╦╗ ╔═╗\n"
        "║║║ ║╣   ║  ╠╦╝ ║ ║      ╠╦╝ ║ ║ ║ ║  ║  ║╣ \n"
        "╩ ╩ ╚═╝  ╩  ╩╚═ ╚═╝      ╩╚═ ╚═╝ ╚═╝  ╩  ╚═╝\n",
        style="bold cyan",
        justify="center"
    )
    subtitle = Text("Metro Route SDK - Developer Tools", style="italic rgb(255,204,0)", justify="center")
    
    rprint(Panel(
        Text.assemble(banner, "\n", subtitle),
        border_style="rgb(255,0,85)",
        padding=(1, 2)
    ))

def print_error(msg):
    console.print(f"[bold red]Error:[/bold red] {msg}")

@click.group(invoke_without_command=True)
@click.pass_context
def cli(ctx):
    """Metro Route Developer CLI.
    
    If run without commands, it opens the interactive journey planner.
    """
    if ctx.invoked_subcommand is None:
        plan()

@cli.command()
def plan():
    """Interactive terminal journey planner."""
    print_banner()
    
    network = questionary.select(
        "Select Metro Network:",
        choices=[
            questionary.Choice("Delhi Metro (DMRC)", value="DMRC"),
            questionary.Choice("Noida Metro (NMRC)", value="NMRC")
        ],
        style=questionary.Style([
            ('qmark', 'fg:#00FFCC bold'),
            ('question', 'fg:#FFCC00 bold'),
            ('answer', 'fg:#00FFCC bold'),
            ('pointer', 'fg:#FF0055 bold'),
            ('highlighted', 'fg:#FF0055 bold'),
            ('selected', 'fg:#00FFCC'),
        ])
    ).ask()
    
    if not network:
        return
        
    with console.status(f"[bold cyan]Fetching {network} stations...", spinner="dots"):
        try:
            if network == "DMRC":
                stations_data = client.search_stations("")
                choices = { s['station_name']: s['station_code'] for s in stations_data }
            else:
                stations_data = client.get_nmrc_stations()
                choices = { s['name']: s['id'] for s in stations_data }
        except Exception as e:
            print_error(str(e))
            return

    from_station_name = questionary.autocomplete(
        "Select Origin Station:",
        choices=list(choices.keys()),
        style=questionary.Style([
            ('qmark', 'fg:#00FFCC bold'),
            ('question', 'fg:#FFCC00 bold'),
            ('answer', 'fg:#00FFCC bold'),
        ])
    ).ask()
    
    if not from_station_name: return
    
    to_station_name = questionary.autocomplete(
        f"Select Destination Station (From {from_station_name}):",
        choices=list(choices.keys()),
        style=questionary.Style([
            ('qmark', 'fg:#00FFCC bold'),
            ('question', 'fg:#FFCC00 bold'),
            ('answer', 'fg:#00FFCC bold'),
        ])
    ).ask()
    
    if not to_station_name: return

    from_code = choices[from_station_name]
    to_code = choices[to_station_name]
    
    with console.status(f"[bold cyan]Planning journey...", spinner="dots"):
        try:
            if network == "DMRC":
                raw = client.plan_journey(from_code, to_code)
                path_nodes = []
                for segment in raw.get("route", []):
                    line_name = segment.get("line", "")
                    for p in segment.get("path", []):
                        path_nodes.append({"name": p.get("name"), "line": line_name})
                route = {
                    "source": raw.get("from_station", raw.get("from", from_station_name)),
                    "destination": raw.get("to_station", raw.get("to", to_station_name)),
                    "fare": raw.get("weekday_fare", 0),
                    "time": raw.get("total_time", "--"),
                    "interchange": len(raw.get("route", [])) - 1 if raw.get("route") else 0,
                    "stations": raw.get("stations", len(path_nodes)),
                    "path": path_nodes
                }
            else:
                raw = client.plan_nmrc_journey(from_code, to_code)
                path_nodes = [{"name": p, "line": "Aqua Line"} for p in raw.get("path", [])]
                route = {
                    "source": raw.get("source", from_station_name),
                    "destination": raw.get("destination", to_station_name),
                    "fare": raw.get("fare", 0),
                    "time": raw.get("time", "--"),
                    "interchange": 0,
                    "stations": raw.get("stations", len(path_nodes)),
                    "path": path_nodes
                }
        except Exception as e:
            print_error(str(e))
            return
            
    # Print Results
    rprint("\n")
    panel_title = Text("🚄 Journey Details", style="bold rgb(0,255,204)")
    
    grid = Table.grid(expand=True)
    grid.add_column()
    grid.add_column(justify="right")
    
    grid.add_row(
        Text(f"From: {route.get('source')}", style="bold rgb(255,204,0)"),
        Text(f"To: {route.get('destination')}", style="bold rgb(255,204,0)")
    )
    
    grid.add_row("\n", "\n")
    
    stats_table = Table(show_header=False, show_edge=False, box=None)
    stats_table.add_column(style="bold white")
    stats_table.add_column(style="bold rgb(0,255,204)")
    
    stats_table.add_row("💰 Fare:", f"₹{route.get('fare', '--')}")
    stats_table.add_row("⏱️  Time:", str(route.get('time', '--')))
    stats_table.add_row("🔄 Interchanges:", str(route.get('interchange', '--')))
    stats_table.add_row("🚉 Stations:", str(route.get('stations', '--')))
    
    grid.add_row(stats_table, "")
    grid.add_row("\n", "\n")
    
    path_text = Text()
    path_text.append("Route Path:\n", style="bold rgb(255,0,85)")
    
    path = route.get('path', [])
    for i, p in enumerate(path):
        icon = "○" if i == 0 else "◉" if i == len(path)-1 else "↓"
        path_text.append(f" {icon} ", style="rgb(122,122,122)")
        path_text.append(f"{p.get('name', 'Unknown')}", style="white")
        if 'line' in p:
            path_text.append(f" ({p['line']})", style="italic rgb(122,122,122)")
        path_text.append("\n")

    grid.add_row(path_text)
    
    rprint(Panel(grid, title=panel_title, border_style="rgb(0,255,204)", padding=(1, 2)))

@cli.command()
def doctor():
    """Run API health and latency checks."""
    console.print(Panel("[bold cyan]🩺 Metro Route SDK Doctor[/bold cyan]", border_style="cyan"))
    
    with console.status("Checking API connectivity..."):
        start_time = time.time()
        try:
            client.search_stations("Rajiv")
            latency = int((time.time() - start_time) * 1000)
            console.print("✅ [bold green]API Connectivity:[/bold green] Online")
            
            color = "green" if latency < 500 else "yellow"
            console.print(f"⚡ [bold cyan]API Latency:[/bold cyan] [{color}]{latency}ms[/{color}]")
        except Exception as e:
            console.print("❌ [bold red]API Connectivity:[/bold red] Failed")
            console.print(f"[bold red]Details:[/bold red] {e}")

@cli.command()
@click.option('--network', default='DMRC', help='Network to export (DMRC/NMRC).')
@click.option('--out', default='stations.json', help='Output file path.')
def export(network, out):
    """Export all station data to a local JSON file."""
    console.print(Panel(f"[bold cyan]💾 Export Stations ({network})[/bold cyan]", border_style="cyan"))
    
    with console.status(f"Fetching {network} stations and saving to {out}..."):
        try:
            if network.upper() == "DMRC":
                data = client.search_stations("")
            else:
                data = client.get_nmrc_stations()
                
            with open(out, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2)
                
            console.print(f"✅ [bold green]Successfully exported data to {out}![/bold green]")
        except Exception as e:
            console.print(f"❌ [bold red]Export failed:[/bold red] {e}")

@cli.command()
def repl():
    """Launch an interactive REPL with the SDK pre-loaded."""
    console.print("[bold cyan]🚇 Metro Route SDK Interactive REPL[/bold cyan]")
    console.print("The [bold yellow]client[/bold yellow] object is already initialized for you.")
    console.print("Example: [italic]client.search_stations('')[/italic]\n")
    
    import code
    variables = globals().copy()
    variables.update(locals())
    shell = code.InteractiveConsole(variables)
    shell.interact()

def main():
    cli()

if __name__ == "__main__":
    main()
