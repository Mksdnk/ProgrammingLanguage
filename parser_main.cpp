#include "parser/parser.h"

#include <cstddef>
#include <exception>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <string_view>

namespace {

std::string_view nodeKindName(parser::NodeKind kind) {
    using parser::NodeKind;
    switch (kind) {
        case NodeKind::Program: return "Программа";
        case NodeKind::TypeAlias: return "Псевдоним типа";
        case NodeKind::Type: return "Тип";
        case NodeKind::ArrayType: return "Тип массива";
        case NodeKind::Variable: return "Переменная";
        case NodeKind::Function: return "Функция";
        case NodeKind::FunctionHead: return "Заголовок функции";
        case NodeKind::Parameter: return "Параметр";
        case NodeKind::Block: return "Блок";
        case NodeKind::If: return "Ветвление";
        case NodeKind::While: return "Цикл while";
        case NodeKind::For: return "Цикл for";
        case NodeKind::Return: return "Возврат";
        case NodeKind::Read: return "Ввод";
        case NodeKind::Print: return "Вывод";
        case NodeKind::Break: return "Выход из цикла";
        case NodeKind::Continue: return "Следующая итерация";
        case NodeKind::EmptyStatement: return "Пустой оператор";
        case NodeKind::ExpressionStatement: return "Оператор-выражение";
        case NodeKind::Missing: return "Пропущено";
        case NodeKind::Identifier: return "Идентификатор";
        case NodeKind::Literal: return "Литерал";
        case NodeKind::ArrayLiteral: return "Литерал массива";
        case NodeKind::Group: return "Выражение в скобках";
        case NodeKind::Call: return "Вызов";
        case NodeKind::Index: return "Индексирование";
        case NodeKind::Cast: return "Приведение типа";
        case NodeKind::Unary: return "Унарная операция";
        case NodeKind::Binary: return "Бинарная операция";
        case NodeKind::Assignment: return "Присваивание";
    }
    return "Неизвестный узел";
}

void printTree(const parser::Node& node, std::size_t depth = 0) {
    std::cout << std::string(depth * 2, ' ')
              << node.token.line << ':' << node.token.column << '\t' << nodeKindName(node.kind);
    if (!node.token.lexeme.empty()) {
        std::cout << '\t' << node.token.lexeme;
    }
    std::cout << '\n';

    for (const auto& child : node.children) {
        printTree(child, depth + 1);
    }
}

} // namespace

int main(int argc, char* argv[]) {
    if (argc > 2) {
        std::cerr << "Использование: " << argv[0] << " [файл программы]\n";
        return 1;
    }

    std::ifstream file;
    std::istream* input = &std::cin;
    if (argc == 2) {
        file.open(argv[1], std::ios::binary);
        if (!file) {
            std::cerr << "Не удалось открыть файл: " << argv[1] << '\n';
            return 1;
        }
        input = &file;
    }

    try {
        const std::string source{std::istreambuf_iterator<char>(*input),
                                 std::istreambuf_iterator<char>()};
        parser::Parser syntax(source);
        printTree(syntax.parse());
    } catch (const std::exception& error) {
        std::cerr << "Ошибка: " << error.what() << '\n';
        return 1;
    }
    return 0;
}
