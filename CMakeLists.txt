cmake_minimum_required(VERSION 3.16)
project(ProgrammingLanguage LANGUAGES CXX)

add_library(lexer STATIC
    src/lexer/token.cpp
    src/lexer/trie.cpp
    src/lexer/lexer.cpp
)
target_include_directories(lexer PUBLIC src)
target_compile_features(lexer PUBLIC cxx_std_17)
